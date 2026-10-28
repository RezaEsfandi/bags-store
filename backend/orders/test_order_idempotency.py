from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import Address
from products.models import Category, Product, ProductVariant
from .models import Cart, CartItem, Order


class OrderIdempotencyTests(TestCase):
    @override_settings(CORS_ALLOWED_ORIGINS=['https://store.example.test'])
    def test_browser_can_send_idempotency_header_to_checkout(self):
        response = APIClient().options('/api/v1/orders/create_order/',
            HTTP_ORIGIN='https://store.example.test', HTTP_ACCESS_CONTROL_REQUEST_METHOD='POST',
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS='authorization,content-type,idempotency-key')
        self.assertIn('idempotency-key', response.headers.get('Access-Control-Allow-Headers', ''))

    def setUp(self):
        self.user = get_user_model().objects.create_user(mobile='09122222221')
        self.other = get_user_model().objects.create_user(mobile='09122222222')
        category = Category.objects.create(name='Bags', slug='bags')
        product = Product.objects.create(name='Bag', slug='bag', category=category, base_price=100)
        self.variant = ProductVariant.objects.create(product=product, sku='BAG', price=100, stock=10)
        self.addresses = {}
        for user in [self.user, self.other]:
            self.addresses[user.pk] = Address.objects.create(user=user, title='Home', full_name='User',
                mobile=user.mobile, province='Tehran', city='Tehran', address='Street', postal_code='1234567890')
            cart = Cart.objects.create(user=user)
            CartItem.objects.create(cart=cart, variant=self.variant, quantity=2)
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def create(self, user=None, key='checkout-123'):
        user = user or self.user
        self.client.force_authenticate(user)
        return self.client.post('/api/v1/orders/create_order/', {'address_id': self.addresses[user.pk].pk},
                                format='json', HTTP_IDEMPOTENCY_KEY=key)

    def test_repeated_key_returns_same_order_without_reserving_again(self):
        first = self.create()
        second = self.create()
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200, second.data)
        self.assertEqual(second.data['id'], first.data['id'])
        self.assertEqual(Order.objects.filter(user=self.user).count(), 1)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.reserved_stock, 2)

    def test_same_key_is_scoped_to_authenticated_user(self):
        first = self.create()
        second = self.create(user=self.other)
        self.assertEqual(second.status_code, 201)
        self.assertNotEqual(first.data['id'], second.data['id'])
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.reserved_stock, 4)

    def test_invalid_or_oversized_key_rejected_before_creating_order(self):
        for key in ['', 'a' * 129, 'has spaces', 'عربی', 'bad/key']:
            response = self.create(key=key)
            self.assertEqual(response.status_code, 400, key)
        self.assertFalse(Order.objects.exists())
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.reserved_stock, 0)

    def test_user_key_is_enforced_in_database(self):
        response = self.create()
        order = Order.objects.get(pk=response.data['id'])
        order.pk = None
        order.order_number = 'ANOTHER-ORDER'
        with self.assertRaises(IntegrityError), transaction.atomic():
            order.save(force_insert=True)
