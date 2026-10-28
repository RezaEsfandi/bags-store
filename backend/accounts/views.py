from rest_framework import status, generics, permissions, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth import get_user_model
from django.conf import settings
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.db.models import DecimalField, Value
from django.db import transaction
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework_simplejwt.tokens import RefreshToken
from .models import OTPVerification, Address, NewsletterSubscriber, ContactMessage, SiteSetting
from .serializers import (
    SendOTPSerializer, VerifyOTPSerializer, UserSerializer,
    UserProfileSerializer, AddressSerializer, TokenSerializer,
    AdminCustomerSerializer, NewsletterSubscriberSerializer,
    ContactMessageSerializer, AdminContactMessageSerializer, SiteSettingSerializer
)
from .utils import send_sms
from .auth_limits import (client_address, require_rate, require_resend_cooldown,
                          admin_identity, require_admin_budget, clear_admin_failures)

User = get_user_model()


class AdminLoginView(APIView):
    """Authenticate an existing active staff user with email and password."""
    permission_classes = [permissions.AllowAny]
    throttle_classes = []

    def post(self, request):
        if not hasattr(request.data, 'get'):
            return Response({'error': 'Email and password are required'}, status=400)
        email = request.data.get('email')
        password = request.data.get('password')
        if not isinstance(email, str) or not isinstance(password, str):
            return Response({'error': 'Email and password must be strings'}, status=400)
        email = email.strip()

        if not email or not password or len(email) > 254 or len(password) > 1024:
            return Response(
                {'error': 'Email and password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response({'error': 'A valid email address is required'}, status=400)

        require_rate('admin-ip', client_address(request), settings.AUTH_ADMIN_IP_LIMIT, settings.AUTH_ADMIN_IP_WINDOW)
        identity = admin_identity(request, email)
        require_admin_budget(identity)
        user = User.objects.filter(
            email__iexact=email,
            is_staff=True,
            is_active=True,
        ).first()

        # Keep the error deliberately generic to avoid account enumeration.
        if user is None:
            User().set_password(password)
        if user is None or not user.check_password(password):
            require_rate('admin-failure', identity, settings.AUTH_ADMIN_FAILURE_LIMIT, settings.AUTH_ADMIN_FAILURE_WINDOW)
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        clear_admin_failures(identity)
        refresh = RefreshToken.for_user(user)
        return Response({
            'access_token': str(refresh.access_token),
            'refresh_token': str(refresh),
            'user': {
                'id': user.id,
                'name': user.full_name or user.mobile,
                'email': user.email,
                'role': 'admin' if user.is_superuser else 'staff',
            }
        })

class SendOTPView(APIView):
    """Send OTP code to mobile number"""
    permission_classes = [permissions.AllowAny]
    throttle_classes = []
    
    def post(self, request):
        from django.conf import settings
        if not settings.DEBUG:
            required = {
                'kavenegar': ('KAVENEGAR_API_KEY',),
                'ghasedak': ('GHASEDAK_API_KEY', 'GHASEDAK_LINE_NUMBER'),
                'custom': ('SMS_API_URL', 'SMS_API_KEY'),
            }.get(settings.SMS_PROVIDER)
            if not required or not all(getattr(settings, key, '') for key in required):
                return Response({'error': 'SMS service is not configured.'}, status=503)
        require_rate('send-ip', client_address(request), settings.AUTH_SEND_IP_LIMIT, settings.AUTH_SEND_IP_WINDOW)
        serializer = SendOTPSerializer(data=request.data)
        if serializer.is_valid():
            mobile = serializer.validated_data['mobile']
            require_resend_cooldown(mobile)
            
            # Create OTP
            otp = OTPVerification.create_otp(mobile)
            
            # Send SMS
            message = f"کد تایید شما: {otp.code}\nاعتبار: 2 دقیقه"
            sms_sent = send_sms(mobile, message)
            
            if not sms_sent:
                return Response(
                    {'error': 'Failed to send SMS'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            
            data = {
                'message': 'OTP sent successfully',
                'expires_in': 120  # seconds
            }
            if settings.DEBUG and settings.SMS_PROVIDER == 'console':
                data['development_code'] = otp.code
            return Response(data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StoreConfigView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from orders.models import ShippingMethod
        thresholds = list(ShippingMethod.objects.filter(is_active=True, free_shipping_threshold__isnull=False)
                          .values_list('free_shipping_threshold', flat=True))
        sms_required = {'kavenegar': ('KAVENEGAR_API_KEY',),
                        'ghasedak': ('GHASEDAK_API_KEY', 'GHASEDAK_LINE_NUMBER'),
                        'custom': ('SMS_API_URL', 'SMS_API_KEY')}.get(settings.SMS_PROVIDER)
        sms_ready = (settings.DEBUG if settings.SMS_PROVIDER == 'console' else
                     bool(sms_required and all(getattr(settings, key, '') for key in sms_required)))
        payment_ready = (settings.DEBUG if settings.PAYMENT_PROVIDER == 'demo' else
                         settings.PAYMENT_PROVIDER == 'zarinpal' and bool(settings.ZARINPAL_MERCHANT_ID))
        return Response({'project_id': settings.STORE_PROFILE['id'],
                         'demo_mode': settings.DEBUG and settings.PAYMENT_PROVIDER == 'demo',
                         'sms_provider': settings.SMS_PROVIDER, 'sms_ready': sms_ready,
                         'payment_provider': settings.PAYMENT_PROVIDER, 'payment_ready': payment_ready,
                         'payment_sandbox': settings.PAYMENT_PROVIDER == 'zarinpal' and settings.ZARINPAL_SANDBOX,
                         'free_shipping_from': min(thresholds) if thresholds else None})


class VerifyOTPView(APIView):
    """Verify OTP and login/register user"""
    permission_classes = [permissions.AllowAny]
    throttle_classes = []
    
    def post(self, request):
        require_rate('verify-ip', client_address(request), settings.AUTH_VERIFY_IP_LIMIT, settings.AUTH_VERIFY_IP_WINDOW)
        serializer = VerifyOTPSerializer(data=request.data)
        if serializer.is_valid():
            mobile = serializer.validated_data['mobile']
            with transaction.atomic():
                otp = OTPVerification.objects.filter(mobile=mobile, is_verified=False).order_by('-created_at', '-pk').first()
                if otp is None or not otp.claim(serializer.validated_data['code']):
                    return Response({'error': 'Invalid OTP code'}, status=400)
                user = User.objects.select_for_update().filter(mobile=mobile).first()
                if user is not None and not user.is_active:
                    return Response({'error': 'Invalid OTP code'}, status=400)
                created = user is None
                if user is None:
                    user, created = User.objects.get_or_create(mobile=mobile, defaults={'is_active': True})
                if not user.is_active:
                    return Response({'error': 'Invalid OTP code'}, status=400)
                tokens = TokenSerializer.get_tokens_for_user(user)
                return Response({
                    'message': 'Account created successfully' if created else 'Login successful',
                    'is_new_user': created,
                    **tokens
                })

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(generics.RetrieveUpdateAPIView):
    """Get and update user profile"""
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user


class AddressListCreateView(generics.ListCreateAPIView):
    """List and create user addresses"""
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Get, update and delete address"""
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def logout_view(request):
    """Logout user (for token blacklisting)"""
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            from rest_framework_simplejwt.tokens import RefreshToken
            token = RefreshToken(refresh_token)
            token.blacklist()
        return Response({'message': 'Logout successful'})
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_400_BAD_REQUEST
        )


class NewsletterSubscribeView(generics.CreateAPIView):
    serializer_class = NewsletterSubscriberSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        email = (request.data.get('email') or '').strip().lower()
        existing = NewsletterSubscriber.objects.filter(email=email).first()
        if existing:
            if not existing.is_active:
                existing.is_active = True
                existing.save(update_fields=['is_active'])
            return Response(
                {'message': 'Subscribed successfully', 'email': existing.email},
                status=status.HTTP_200_OK,
            )

        serializer = self.get_serializer(data={'email': email})
        serializer.is_valid(raise_exception=True)
        subscriber = serializer.save()
        return Response(
            {'message': 'Subscribed successfully', 'email': subscriber.email},
            status=status.HTTP_201_CREATED,
        )


class ContactMessageCreateView(generics.CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]


class AdminCustomerListView(generics.ListAPIView):
    serializer_class = AdminCustomerSerializer
    permission_classes = [permissions.IsAdminUser]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['mobile', 'full_name', 'email']
    ordering_fields = ['created_at', 'full_name', 'mobile']
    ordering = ['-created_at']

    def get_queryset(self):
        return (
            User.objects.filter(is_staff=False)
            .annotate(
                orders_count=Count('orders', distinct=True),
                total_spent=Coalesce(
                    Sum(
                        'orders__total',
                        filter=Q(orders__status__in=['paid', 'processing', 'shipped', 'delivered']),
                    ),
                    Value(0),
                    output_field=DecimalField(max_digits=12, decimal_places=0),
                ),
            )
        )


class AdminCustomerDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = AdminCustomerSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_queryset(self):
        return (
            User.objects.filter(is_staff=False)
            .annotate(
                orders_count=Count('orders', distinct=True),
                total_spent=Coalesce(
                    Sum(
                        'orders__total',
                        filter=Q(orders__status__in=['paid', 'processing', 'shipped', 'delivered']),
                    ),
                    Value(0),
                    output_field=DecimalField(max_digits=12, decimal_places=0),
                ),
            )
        )


class AdminContactMessageListView(generics.ListAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = AdminContactMessageSerializer
    permission_classes = [permissions.IsAdminUser]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'email', 'mobile', 'subject', 'message']
    ordering_fields = ['created_at', 'is_read']
    ordering = ['-created_at']


class AdminSubscriberListView(generics.ListAPIView):
    from .serializers import AdminNewsletterSubscriberSerializer
    queryset = NewsletterSubscriber.objects.all()
    serializer_class = AdminNewsletterSubscriberSerializer
    permission_classes = [permissions.IsAdminUser]
    filter_backends = [filters.SearchFilter]
    search_fields = ['email']


class AdminSubscriberDetailView(generics.RetrieveUpdateAPIView):
    from .serializers import AdminNewsletterSubscriberSerializer
    queryset = NewsletterSubscriber.objects.all()
    serializer_class = AdminNewsletterSubscriberSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['get', 'patch', 'head', 'options']


class AdminContactMessageDetailView(generics.RetrieveUpdateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = AdminContactMessageSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['get', 'patch', 'head', 'options']


class AdminSiteSettingListCreateView(generics.ListCreateAPIView):
    queryset = SiteSetting.objects.exclude(key='storefront_content')
    serializer_class = SiteSettingSerializer
    permission_classes = [permissions.IsAdminUser]


class AdminSiteSettingDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SiteSetting.objects.all()
    serializer_class = SiteSettingSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_object(self):
        instance = super().get_object()
        if instance.key == 'storefront_content':
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'برای محتوای منتشرشده از ویرایشگر اختصاصی /site-content استفاده کنید.'})
        return instance


class AdminLogTailView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            limit = max(1, min(int(request.query_params.get('limit', 200)), 200))
        except (TypeError, ValueError):
            limit = 200

        log_path = settings.BASE_DIR / 'logs' / 'django.log'
        if not log_path.exists():
            return Response({'lines': []})

        with log_path.open('r', encoding='utf-8', errors='replace') as handle:
            lines = handle.readlines()[-limit:]

        return Response({'lines': [line.rstrip('\n') for line in lines]})
