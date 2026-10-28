import io
import tempfile

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Category, Color, Product, ProductVariant


class PublicVariantContractTests(TestCase):
    def test_list_and_detail_only_expose_purchasable_variants_with_specifications(self):
        category = Category.objects.create(name='Bags', slug='bags')
        product = Product.objects.create(name='Bag', slug='bag', category=category, base_price=100,
                                         specifications={'material': 'Leather'})
        visible = ProductVariant.objects.create(product=product, sku='VISIBLE', price=120, stock=8, reserved_stock=3)
        disabled_color = Color.objects.create(name='Hidden', hex_code='#112233', is_active=False)
        ProductVariant.objects.create(product=product, color=disabled_color, sku='HIDDEN-COLOR', price=1, stock=100)
        active_color = Color.objects.create(name='Pink', hex_code='#112234')
        ProductVariant.objects.create(product=product, color=active_color, sku='DISABLED', price=1, stock=100, is_active=False)
        client = APIClient()
        listing = client.get('/api/v1/products/').data['results'][0]
        detail = client.get('/api/v1/products/bag/').data
        for payload in [listing, detail]:
            self.assertEqual(payload['specifications'], {'material': 'Leather'})
            self.assertEqual([v['id'] for v in payload['variants']], [visible.pk])
            self.assertEqual(payload['variants'][0]['available_stock'], 5)
            self.assertEqual(int(payload['variants'][0]['price']), 120)


class LilaSeedTests(TestCase):
    @override_settings(DEBUG=True)
    def test_seed_publishes_lila_content_without_placeholder_brand_or_contact(self):
        from accounts.models import SiteSetting
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            call_command('seed_lila', stdout=io.StringIO())
        payload = APIClient().get('/api/v1/auth/storefront/').data
        self.assertEqual(payload['brand']['name'], 'لیلا')
        self.assertEqual(payload['home']['hero']['image'], '/images/lila/hero.webp')
        self.assertEqual(payload['home']['hero']['primary_href'], '/shop')
        self.assertEqual(payload['contact']['phone'], '')
        self.assertEqual(payload['contact']['email'], '')
        self.assertEqual(payload['contact']['hours'], '')
        self.assertTrue(SiteSetting.objects.filter(key='storefront_content').exists())
        self.assertNotIn('فقط در مرورگر', str(payload['pages']['about']))

    @override_settings(DEBUG=True)
    def test_seed_preserves_explicit_custom_published_content_without_merging(self):
        from accounts.models import SiteSetting
        custom = {'brand': {'name': 'فروشگاه اختصاصی'}, 'announcement': {'text': 'خبر تازه'}}
        stored = SiteSetting.objects.create(key='storefront_content', value=custom)
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            call_command('seed_lila', stdout=io.StringIO())
            call_command('seed_lila', stdout=io.StringIO())
        stored.refresh_from_db()
        self.assertEqual(stored.value, custom)
        self.assertEqual(SiteSetting.objects.filter(key='storefront_content').count(), 1)

    @override_settings(DEBUG=False)
    def test_seed_is_disabled_in_production(self):
        with self.assertRaises(CommandError):
            call_command('seed_lila', stdout=io.StringIO())
        self.assertEqual(Product.objects.count(), 0)

    @override_settings(DEBUG=True)
    def test_seed_imports_local_images_and_preserves_all_existing_edits_on_repeat(self):
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            call_command('seed_lila', stdout=io.StringIO())
            self.assertEqual(Product.objects.filter(brand__slug='lila').count(), 24)
            product = Product.objects.get(slug='rose')
            self.assertEqual(product.name, 'کیف مجلسی رُز')
            self.assertEqual(product.images.count(), 2)
            self.assertTrue(product.images.first().image.storage.exists(product.images.first().image.name))
            variant = product.variants.first()
            variant.stock, variant.price = 2, 123
            variant.save()
            product.name, product.specifications, product.is_active = 'Edited', {'custom': True}, False
            product.save()
            image = product.images.first()
            image.alt_text = 'Edited photo'
            image.save()
            call_command('seed_lila', stdout=io.StringIO())
            product.refresh_from_db()
            variant.refresh_from_db()
            image.refresh_from_db()
            self.assertEqual((product.name, product.specifications, product.is_active), ('Edited', {'custom': True}, False))
            self.assertEqual((variant.stock, int(variant.price)), (2, 123))
            self.assertEqual(image.alt_text, 'Edited photo')
            self.assertEqual(product.images.count(), 2)
