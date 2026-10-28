from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest import skipUnless

from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection, connections
from django.test import TransactionTestCase
from rest_framework.test import APIClient

from payments.models import Payment
from products.models import Category, Product, ProductVariant
from .models import Order, OrderItem, ReturnRequest


@skipUnless(connection.vendor == 'postgresql', 'Requires real PostgreSQL row locks')
class ConcurrentReturnTests(TransactionTestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_superuser(mobile='09121111111', password='test-owner-password')
        buyer = get_user_model().objects.create_user(mobile='09121111112')
        category = Category.objects.create(name='Bags', slug='bags')
        product = Product.objects.create(name='Bag', slug='concurrent-return', category=category, base_price=100)
        self.variant = ProductVariant.objects.create(product=product, sku='CONCURRENT-RETURN', price=100, stock=8)
        order = Order.objects.create(user=buyer, order_number='CONCURRENT-RETURN', status='delivered', subtotal=200, total=200)
        OrderItem.objects.create(order=order, variant=self.variant, product_name='Bag', quantity=2, price=100)
        payment = Payment.objects.create(user=buyer, order=order, gateway='demo', amount=200, status='success')
        self.record = ReturnRequest.objects.create(order=order, payment=payment, reason='Damaged', status='approved')

    def compete(self, action, data):
        barrier = Barrier(2)

        def attempt():
            close_old_connections()
            try:
                client = APIClient()
                client.force_authenticate(self.owner)
                barrier.wait(timeout=15)
                response = client.post(f'/api/v1/admin/returns/{self.record.pk}/{action}/', data, format='json')
                return response.status_code
            finally:
                connections['default'].close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(attempt) for _ in range(2)]
            return [future.result(timeout=30) for future in futures]

    def test_simultaneous_receipts_restore_stock_exactly_once(self):
        self.assertEqual(self.compete('receive', {'confirmed': True, 'restock': True}), [200, 200])
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 10)
        self.record.refresh_from_db()
        self.assertEqual(self.record.status, 'received')

    def test_simultaneous_matching_refund_evidence_is_idempotent(self):
        client = APIClient()
        client.force_authenticate(self.owner)
        self.assertEqual(client.post(f'/api/v1/admin/returns/{self.record.pk}/receive/', {'confirmed': True, 'restock': True}, format='json').status_code, 200)
        self.assertEqual(self.compete('record-refund', {'amount': 200, 'reference': 'EXTERNAL-LAB-1', 'note': 'Test evidence'}), [200, 200])
        self.variant.refresh_from_db()
        self.record.refresh_from_db()
        self.assertEqual(self.variant.stock, 10)
        self.assertEqual(self.record.status, 'refunded')
        self.assertEqual(Payment.objects.get(pk=self.record.payment_id).status, 'refunded')
