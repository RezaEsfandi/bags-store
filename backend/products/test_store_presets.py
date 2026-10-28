import io
import json
from pathlib import Path

from django.conf import settings
from django.core.management import call_command, CommandError
from django.test import SimpleTestCase, TestCase, override_settings

from accounts.storefront import validate_content
from products.models import Product, ProductVariant


class StorePresetContractTests(SimpleTestCase):
    def test_all_presets_use_the_publication_contract(self):
        for path in (settings.BASE_DIR.parent / 'store-presets').glob('*.json'):
            with self.subTest(preset=path.stem):
                content = json.loads(path.read_text(encoding='utf-8'))['content']
                self.assertEqual(validate_content(content), content)


class StoreDemoTests(TestCase):
    @override_settings(DEBUG=True, STORE_PROFILE={'id': 'test-bags', 'preset': 'bags'})
    def test_bag_seed_is_repeatable_and_preserves_edited_inventory(self):
        call_command('seed_store_demo', stdout=io.StringIO())
        self.assertEqual(Product.objects.count(), 6)
        self.assertFalse(Product.objects.exclude(gender='', age_group='').exists())
        variant = ProductVariant.objects.first()
        variant.stock = 0
        variant.save()
        call_command('seed_demo', stdout=io.StringIO())
        variant.refresh_from_db()
        self.assertEqual(variant.stock, 0)
        self.assertEqual(Product.objects.count(), 6)
        self.assertTrue(ProductVariant.objects.filter(size=None, color=None).exists())

    @override_settings(DEBUG=False)
    def test_demo_seed_refuses_production_before_creating_data(self):
        with self.assertRaises(CommandError):
            call_command('seed_store_demo', stdout=io.StringIO())
        self.assertFalse(Product.objects.exists())
