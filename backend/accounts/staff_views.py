from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from rest_framework import serializers, generics
from rest_framework.response import Response
from rest_framework.views import APIView
from core.permissions import OwnerPermission, RolePermission, ROLES, admin_identity

User = get_user_model()


class StaffSerializer(serializers.ModelSerializer):
    roles = serializers.ListField(child=serializers.ChoiceField(choices=ROLES), allow_empty=True, write_only=True)
    password = serializers.CharField(write_only=True, required=False, trim_whitespace=False, max_length=1024)
    email = serializers.EmailField(required=True, allow_blank=False)

    class Meta:
        model = User
        fields = ['id', 'mobile', 'full_name', 'email', 'is_active', 'is_superuser', 'roles', 'password']
        read_only_fields = ['id', 'is_superuser']

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError({'detail': 'Expected an object.'})
        if set(data) - set(self.fields) or any(key in data for key in ['is_superuser', 'is_staff', 'groups', 'user_permissions']):
            raise serializers.ValidationError({'detail': 'Unsupported staff fields.'})
        return super().to_internal_value(data)

    def to_representation(self, instance):
        result = super().to_representation(instance)
        result['roles'] = list(ROLES) if instance.is_superuser else list(instance.groups.filter(name__in=ROLES).values_list('name', flat=True))
        return result

    def validate(self, attrs):
        if self.instance and self.instance.is_superuser:
            raise serializers.ValidationError('Superuser accounts cannot be changed here.')
        if not self.instance and 'password' not in attrs:
            raise serializers.ValidationError({'password': 'An initial password is required.'})
        email = attrs.get('email', getattr(self.instance, 'email', '')).strip().lower()
        matches = User.objects.filter(email__iexact=email)
        if self.instance:
            matches = matches.exclude(pk=self.instance.pk)
        if matches.exists():
            raise serializers.ValidationError({'email': 'This email is already in use.'})
        if 'email' in attrs:
            attrs['email'] = email
        candidate = User(mobile=attrs.get('mobile', getattr(self.instance, 'mobile', '')), email=email,
                         full_name=attrs.get('full_name', getattr(self.instance, 'full_name', '')))
        if 'password' in attrs:
            try:
                validate_password(attrs['password'], candidate)
            except ValidationError as error:
                raise serializers.ValidationError({'password': error.messages})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        roles = validated_data.pop('roles')
        password = validated_data.pop('password')
        user = User.objects.create_user(password=password, is_staff=True, **validated_data)
        user.groups.set([Group.objects.get_or_create(name=role)[0] for role in roles])
        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        roles = validated_data.pop('roles', None)
        password = validated_data.pop('password', None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=['password'])
        if roles is not None:
            instance.groups.set([Group.objects.get_or_create(name=role)[0] for role in roles])
        return instance


class StaffListCreateView(generics.ListCreateAPIView):
    permission_classes = [OwnerPermission]
    serializer_class = StaffSerializer
    pagination_class = None
    queryset = User.objects.filter(is_staff=True).order_by('id')


class StaffDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [OwnerPermission]
    serializer_class = StaffSerializer
    queryset = User.objects.filter(is_staff=True)
    http_method_names = ['get', 'patch', 'head', 'options']


class StaffSessionPermission(RolePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.is_staff)


class AdminMeView(APIView):
    permission_classes = [StaffSessionPermission]

    def get(self, request):
        return Response(admin_identity(request.user))
