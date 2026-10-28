import tempfile
from io import StringIO

from django.core.management import call_command, CommandError
from django.test import TestCase, override_settings
from orders.models import ShippingMethod
from .models import Product


@override_settings(DEBUG=True, STORE_PROFILE={'id': 'test-kids', 'preset': 'kids'})
class DemoSeedTest(TestCase):
    def test_demo_seed_is_purchasable_and_does_not_reset_inventory_on_repeat(self):
        with tempfile.TemporaryDirectory() as media:
            with override_settings(MEDIA_ROOT=media):
                call_command('seed_demo', stdout=StringIO())
                products = Product.objects.filter(slug__startswith='demo-')
                self.assertEqual(products.count(), 12)
                self.assertTrue(ShippingMethod.objects.filter(is_active=True).exists())
                for product in products:
                    self.assertTrue(product.images.exists())
                    self.assertTrue(product.variants.filter(stock__gt=0).exists())
                variant = products.first().variants.first()
                variant.stock = 1
                variant.save()
                call_command('seed_demo', stdout=StringIO())
                self.assertEqual(Product.objects.filter(slug__startswith='demo-').count(), 12)
                variant.refresh_from_db()
                self.assertEqual(variant.stock, 1)

    @override_settings(DEBUG=False)
    def test_demo_seed_refuses_production(self):
        with self.assertRaises(CommandError):
            call_command('seed_demo', stdout=StringIO())
