from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from products.models import Category, Product, ProductVariant
from payments.models import Payment
from .models import Order, OrderItem, ReturnRequest


class ReturnWorkflowTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(mobile='09121111111')
        self.other = get_user_model().objects.create_user(mobile='09121111112')
        self.admin = get_user_model().objects.create_superuser(mobile='09121111113', password='test12345')
        product = Product.objects.create(name='Bag', slug='return-bag', base_price=100,
            category=Category.objects.create(name='Bags', slug='returns'))
        self.variant = ProductVariant.objects.create(product=product, sku='RETURN', price=100, stock=8)
        self.order = Order.objects.create(user=self.user, order_number='RETURN-1', status='delivered', subtotal=200, total=200)
        OrderItem.objects.create(order=self.order, variant=self.variant, product_name='Bag', price=100, quantity=2)
        self.payment = Payment.objects.create(user=self.user, order=self.order, amount=200, status='success', gateway='demo')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.url = f'/api/v1/orders/{self.order.pk}/return-request/'

    def request_return(self):
        response = self.client.post(self.url, {'reason': 'Damaged bag'}, format='json')
        self.assertEqual(response.status_code, 201, response.content)
        return response.data['id']

    def action(self, rid, action, payload=None):
        self.client.force_authenticate(self.admin)
        return self.client.post(f'/api/v1/admin/returns/{rid}/{action}/', payload or {}, format='json')

    def test_request_is_owned_and_repeated_submission_is_idempotent(self):
        rid = self.request_return()
        self.assertEqual(self.client.post(self.url, {'reason': 'Again'}).data['id'], rid)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(self.client.post(self.url, {'reason': 'Wrong owner'}).status_code, 404)

    def test_damaged_return_can_be_received_and_refunded_without_restocking(self):
        rid = self.request_return()
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 200)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True}).status_code, 200)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 8)
        self.assertFalse(ReturnRequest.objects.get(pk=rid).restocked)
        self.assertEqual(self.action(rid, 'record-refund', {'amount': 200, 'reference': 'MANUAL-DAMAGED-1', 'note': 'External refund evidence'}).status_code, 200)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 8)

    def test_duplicate_receipt_cannot_change_the_recorded_inventory_decision(self):
        rid = self.request_return()
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 200)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True, 'restock': False}).status_code, 200)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True, 'restock': True}).status_code, 400)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 8)

    def test_customer_return_response_hides_internal_refund_evidence_and_staff_ids(self):
        rid = self.request_return()
        ReturnRequest.objects.filter(pk=rid).update(refund_note='Internal bank reconciliation', refunded_by=self.admin)
        response = self.client.get(self.url)
        for field in ['payment', 'reviewed_by', 'received_by', 'refunded_by', 'refund_note']:
            self.assertNotIn(field, response.data)

    def test_unpaid_and_unbounded_reasons_are_rejected(self):
        for reason in ['', 'x' * 2001]:
            self.assertEqual(self.client.post(self.url, {'reason': reason}).status_code, 400)
        self.payment.status = 'failed'
        self.payment.save()
        self.assertEqual(self.client.post(self.url, {'reason': 'Damaged'}).status_code, 400)

    def test_customer_cannot_review_and_transitions_require_approval(self):
        rid = self.request_return()
        self.assertEqual(self.client.post(f'/api/v1/admin/returns/{rid}/review/', {'decision': 'approved'}).status_code, 403)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True}).status_code, 400)
        self.assertEqual(self.action(rid, 'review', {'decision': 'rejected', 'note': 'Outside policy'}).status_code, 200)
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 400)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True}).status_code, 400)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 8)

    def test_receiving_restocks_once_and_refund_requires_external_evidence(self):
        rid = self.request_return()
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 200)
        self.assertEqual(self.action(rid, 'record-refund', {'amount': 200, 'reference': 'BANK-1', 'note': 'Transferred'}).status_code, 400)
        self.assertEqual(self.action(rid, 'receive').status_code, 400)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True, 'restock': True}).status_code, 200)
        self.assertEqual(self.action(rid, 'receive', {'confirmed': True, 'restock': True}).status_code, 200)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, 10)

        self.assertEqual(self.action(rid, 'record-refund', {'amount': 201, 'reference': 'BANK-1', 'note': 'Transferred'}).status_code, 400)
        self.assertEqual(self.action(rid, 'record-refund', {'amount': 200}).status_code, 400)
        payload = {'amount': 200, 'reference': 'BANK-1', 'note': 'Transferred externally'}
        self.assertEqual(self.action(rid, 'record-refund', payload).status_code, 200)
        self.assertEqual(self.action(rid, 'record-refund', payload).status_code, 200)
        self.assertEqual(self.action(rid, 'record-refund', {**payload, 'reference': 'CHANGED'}).status_code, 400)
        self.order.refresh_from_db()
        self.payment.refresh_from_db()
        self.variant.refresh_from_db()
        self.assertEqual(self.order.status, 'refunded')
        self.assertEqual(self.payment.status, 'refunded')
        self.assertEqual(self.variant.stock, 10)


    def test_approved_and_received_returns_block_fulfillment_but_rejection_allows_it(self):
        self.order.status = 'processing'
        self.order.save()
        rid = self.request_return()
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 200)
        for state in ['approved', 'received', 'refunded']:
            with self.subTest(return_status=state):
                ReturnRequest.objects.filter(pk=rid).update(status=state)
                response = self.client.patch(f'/api/v1/admin/orders/{self.order.pk}/update_status/', {'status': 'shipped'})
                self.assertEqual(response.status_code, 409)
                self.order.refresh_from_db()
                self.assertEqual(self.order.status, 'processing')
        ReturnRequest.objects.filter(pk=rid).update(status='rejected')
        self.assertEqual(self.client.patch(f'/api/v1/admin/orders/{self.order.pk}/update_status/', {'status': 'shipped'}).status_code, 200)

    def test_receiving_rechecks_order_and_payment_before_restoring_stock(self):
        rid = self.request_return()
        self.assertEqual(self.action(rid, 'review', {'decision': 'approved'}).status_code, 200)
        for order_status, payment_status in [('cancelled', 'success'), ('delivered', 'failed')]:
            with self.subTest(order_status=order_status, payment_status=payment_status):
                Order.objects.filter(pk=self.order.pk).update(status=order_status)
                Payment.objects.filter(pk=self.payment.pk).update(status=payment_status)
                self.assertEqual(self.action(rid, 'receive', {'confirmed': True}).status_code, 400)
                self.variant.refresh_from_db()
                self.assertEqual(self.variant.stock, 8)
                self.assertEqual(ReturnRequest.objects.get(pk=rid).status, 'approved')
