from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from core.permissions import OrdersPermission
from payments.models import Payment
from products.models import ProductVariant
from .models import Order, ReturnRequest


class ReturnSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = ReturnRequest
        fields = '__all__'
        read_only_fields = [field.name for field in ReturnRequest._meta.fields]


class CustomerReturnSerializer(ReturnSerializer):
    class Meta(ReturnSerializer.Meta):
        fields = ['id', 'order', 'order_number', 'reason', 'status', 'review_note',
                  'refund_amount', 'refund_reference', 'created_at', 'reviewed_at',
                  'received_at', 'refunded_at']


class ReasonSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=2000)


class ReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=['approved', 'rejected'])
    note = serializers.CharField(max_length=2000, required=False, default='', allow_blank=True)


class RefundSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=10, decimal_places=0, min_value=1)
    reference = serializers.CharField(max_length=255)
    note = serializers.CharField(max_length=2000)


class ReceiptSerializer(serializers.Serializer):
    confirmed = serializers.BooleanField()
    restock = serializers.BooleanField(default=False)


class CustomerReturnView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        order = get_object_or_404(Order, pk=pk, user=request.user)
        obj = ReturnRequest.objects.filter(order=order).first()
        return Response(CustomerReturnSerializer(obj).data if obj else None)

    @transaction.atomic
    def post(self, request, pk):
        order = get_object_or_404(Order.objects.select_for_update(), pk=pk, user=request.user)
        existing = ReturnRequest.objects.filter(order=order).first()
        if existing:
            return Response(CustomerReturnSerializer(existing).data)
        data = ReasonSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        payment = Payment.objects.select_for_update().filter(order=order, user=request.user, status='success', amount=order.total).first()
        if order.status not in {'paid', 'processing', 'shipped', 'delivered'} or not payment:
            raise serializers.ValidationError('Only fully paid orders can be returned.')
        obj = ReturnRequest.objects.create(order=order, payment=payment, **data.validated_data)
        return Response(CustomerReturnSerializer(obj).data, status=201)


class AdminReturnViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ReturnRequest.objects.select_related('order', 'payment').all()
    serializer_class = ReturnSerializer
    permission_classes = [OrdersPermission]
    filterset_fields = ['order', 'status']

    def locked(self):
        obj = self.get_object()
        # Always use order -> request -> payment lock order, including customer creation.
        order = Order.objects.select_for_update().get(pk=obj.order_id)
        obj = ReturnRequest.objects.select_for_update().get(pk=obj.pk)
        obj.order = order
        return obj

    def validate_paid_order(self, obj):
        payment = Payment.objects.select_for_update().get(pk=obj.payment_id)
        if (obj.order.status not in {'paid', 'processing', 'shipped', 'delivered'} or
                payment.status != 'success' or payment.order_id != obj.order_id or
                payment.user_id != obj.order.user_id or payment.amount != obj.order.total):
            raise serializers.ValidationError('The order and original payment are no longer eligible for return.')
        return payment

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def review(self, request, pk=None):
        data = ReviewSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        obj = self.locked()
        if obj.status != 'requested':
            raise serializers.ValidationError('This return has already been reviewed.')
        if data.validated_data['decision'] == 'approved':
            self.validate_paid_order(obj)
        obj.status = data.validated_data['decision']
        obj.review_note = data.validated_data['note']
        obj.reviewed_by = request.user
        obj.reviewed_at = timezone.now()
        obj.save()
        return Response(self.get_serializer(obj).data)

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def receive(self, request, pk=None):
        data = ReceiptSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        restock = data.validated_data['restock']
        obj = self.locked()
        if obj.status in {'received', 'refunded'}:
            if obj.restocked != restock:
                raise serializers.ValidationError('Receipt already recorded with a different inventory decision.')
            return Response(self.get_serializer(obj).data)
        if obj.status != 'approved' or not data.validated_data['confirmed']:
            raise serializers.ValidationError('Approval and confirmation of all returned goods are required.')
        self.validate_paid_order(obj)
        if restock:
            for item in obj.order.items.order_by('variant_id'):
                ProductVariant.objects.filter(pk=item.variant_id).update(stock=F('stock') + item.quantity)
        obj.status = 'received'
        obj.restocked = restock
        obj.received_at = timezone.now()
        obj.received_by = request.user
        obj.save()
        return Response(self.get_serializer(obj).data)

    @action(detail=True, methods=['post'], url_path='record-refund')
    @transaction.atomic
    def record_refund(self, request, pk=None):
        data = RefundSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        obj = self.locked()
        payment = Payment.objects.select_for_update().get(pk=obj.payment_id)
        evidence = data.validated_data
        if obj.status == 'refunded':
            if (obj.refund_amount, obj.refund_reference, obj.refund_note) != (evidence['amount'], evidence['reference'], evidence['note']):
                raise serializers.ValidationError('Refund already recorded with different evidence.')
            return Response(self.get_serializer(obj).data)
        if obj.status != 'received' or not obj.received_at or payment.status != 'success':
            raise serializers.ValidationError('Confirmed returned goods and a successful payment are required.')
        self.validate_paid_order(obj)
        if evidence['amount'] != obj.order.total or evidence['amount'] > payment.amount:
            raise serializers.ValidationError('Full-order refund must equal the order total and cannot exceed the paid amount.')
        obj.status = 'refunded'
        obj.refund_amount = evidence['amount']
        obj.refund_reference = evidence['reference']
        obj.refund_note = evidence['note']
        obj.refunded_by = request.user
        obj.refunded_at = timezone.now()
        obj.save()
        payment.status = 'refunded'
        payment.save(update_fields=['status', 'updated_at'])
        Order.objects.filter(pk=obj.order_id).update(status='refunded', updated_at=timezone.now())
        return Response(self.get_serializer(obj).data)
