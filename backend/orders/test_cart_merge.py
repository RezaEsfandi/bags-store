from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Cart, CartItem
from products.models import Category, Product, ProductVariant


class CartMergeTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(mobile='09120000001')
        self.other = get_user_model().objects.create_user(mobile='09120000002')
        category = Category.objects.create(name='Bags', slug='bags')
        self.product = Product.objects.create(name='Bag', slug='bag', category=category, base_price=100)
        self.variant = ProductVariant.objects.create(product=self.product, sku='BAG', price=100, stock=8, reserved_stock=2)
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def merge(self, items):
        return self.client.post('/api/v1/cart/merge/', {'items': items}, format='json')

    def test_merge_uses_max_quantity_and_preserves_other_cart_items(self):
        cart = Cart.objects.create(user=self.user)
        CartItem.objects.create(cart=cart, variant=self.variant, quantity=3)
        second = Product.objects.create(name='Second', slug='second', category=self.product.category, base_price=50)
        other_variant = ProductVariant.objects.create(product=second, sku='SECOND', price=50, stock=10)
        CartItem.objects.create(cart=cart, variant=other_variant, quantity=2)
        payload = [{'variant_id': self.variant.pk, 'quantity': 4}, {'variant_id': self.variant.pk, 'quantity': 2}]
        for _ in range(2):
            response = self.merge(payload)
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data['total_items'], 6)
            self.assertEqual(CartItem.objects.get(cart=cart, variant=self.variant).quantity, 4)
        self.assertEqual(cart.items.count(), 2)

    def test_merge_clamps_new_stock_and_skips_missing_or_disabled_variants(self):
        disabled = Product.objects.create(name='Disabled', slug='disabled', category=self.product.category, base_price=50, is_active=False)
        hidden = ProductVariant.objects.create(product=disabled, sku='HIDDEN', price=50, stock=10)
        response = self.merge([{'variant_id': self.variant.pk, 'quantity': 99},
                               {'variant_id': hidden.pk, 'quantity': 1},
                               {'variant_id': 999999, 'quantity': 1}])
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['items'][0]['quantity'], 6)
        self.assertEqual({warning['code'] for warning in response.data['merge_warnings']}, {'stock_limited', 'unavailable'})
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.reserved_stock, 2)

    def test_stock_conflict_does_not_reduce_existing_cart_silently(self):
        cart = Cart.objects.create(user=self.user)
        CartItem.objects.create(cart=cart, variant=self.variant, quantity=8)
        response = self.merge([{'variant_id': self.variant.pk, 'quantity': 10}])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['items'][0]['quantity'], 8)
        self.assertEqual(response.data['merge_warnings'][0]['code'], 'stock_limited')

    def test_merge_is_owned_and_requires_authentication(self):
        other_cart = Cart.objects.create(user=self.other)
        CartItem.objects.create(cart=other_cart, variant=self.variant, quantity=5)
        response = self.merge([{'variant_id': self.variant.pk, 'quantity': 1}])
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(response.data['id'], other_cart.pk)
        self.assertEqual(other_cart.items.get().quantity, 5)
        self.client.force_authenticate(None)
        self.assertEqual(self.merge([]).status_code, 401)

    def test_invalid_batch_cannot_partially_mutate_cart(self):
        for bad in [0, -1, 1.5, True, 'bad']:
            response = self.merge([{'variant_id': self.variant.pk, 'quantity': 2}, {'variant_id': self.variant.pk, 'quantity': bad}])
            self.assertEqual(response.status_code, 400, (bad, response.data))
            self.assertFalse(CartItem.objects.filter(cart__user=self.user).exists())
        self.assertEqual(self.client.post('/api/v1/cart/merge/', {}, format='json').status_code, 400)
