import copy
import io
import json

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext

from accounts.models import SiteSetting
from accounts.storefront import DEFAULT_CONTENT
from orders.models import ShippingMethod
from .models import Category, Product, ProductImage, ProductVariant, Color


class LaunchAuditTests(TestCase):
    def report(self, **options):
        output = io.StringIO()
        call_command('audit_launch', json=True, stdout=output, **options)
        return json.loads(output.getvalue())

    def product(self, **changes):
        return Product.objects.create(category=Category.objects.create(name='Bags', slug='bags'),
                                      name='Private product name', slug='bag', base_price=10, **changes)

    def test_reports_missing_public_product_fields_and_demo_without_writing(self):
        product = self.product(description='', specifications={'lila_id': 'private-demo-marker'})
        before = list(Product.objects.values())
        with CaptureQueriesContext(connection) as queries:
            report = self.report()
        self.assertEqual(report['counts']['public_products'], 1)
        entry = report['products'][0]
        self.assertEqual(entry['id'], product.pk)
        self.assertEqual(set(entry['issues']), {'missing_photo', 'missing_description', 'missing_material',
                                              'missing_dimensions', 'missing_active_variants',
                                              'missing_positive_price', 'missing_available_stock', 'demo_product'})
        self.assertEqual(list(Product.objects.values()), before)
        self.assertTrue(all(query['sql'].lstrip().upper().startswith('SELECT') for query in queries))
        self.assertNotIn('Private product name', json.dumps(report))
        self.assertNotIn('private-demo-marker', json.dumps(report))

    def test_complete_merchant_data_passes_strict_and_does_not_disclose_contacts(self):
        product = self.product(description='Merchant verified description', specifications={'material': 'Cotton', 'dimensions': '20x30 cm'})
        ProductImage.objects.create(product=product, image='products/merchant.jpg')
        ProductVariant.objects.create(product=product, sku='REAL-1', price=100, stock=4)
        content = copy.deepcopy(DEFAULT_CONTENT)
        content['contact'].update({key: 'merchant-private-value' for key in ['phone', 'mobile', 'email', 'address', 'hours']})
        for policy in ['shipping', 'returns', 'privacy']:
            content['pages'][policy].update(enabled=True, description='Merchant approved policy', sections=[{'title': 'Policy', 'body': 'Verified merchant terms'}])
        SiteSetting.objects.create(key='storefront_content', value=content)
        ShippingMethod.objects.create(name='Merchant delivery', base_cost=100)
        report = self.report(strict=True)
        self.assertEqual(report['blocker_count'], 0)
        self.assertNotIn('merchant-private-value', json.dumps(report))

    def test_defaults_missing_shipping_and_unpublished_content_are_blockers(self):
        report = self.report()
        self.assertIn('missing_published_storefront_content', report['issues'])
        self.assertIn('missing_active_shipping_method', report['issues'])
        with self.assertRaises(CommandError):
            self.report(strict=True)
        SiteSetting.objects.create(key='storefront_content', value=copy.deepcopy(DEFAULT_CONTENT))
        report = self.report()
        for policy in ['shipping', 'returns', 'privacy']:
            self.assertIn('default_policy.' + policy, report['issues'])
        for field in ['phone', 'mobile', 'email', 'address', 'hours']:
            self.assertIn('missing_contact.' + field, report['issues'])

    def test_hidden_products_excluded_and_inactive_options_or_reserved_stock_not_sellable(self):
        product = self.product(description='Valid', specifications={'material': 'Cotton', 'dimensions': '20cm'})
        color = Color.objects.create(name='Hidden', hex_code='#ffffff', is_active=False)
        variant = ProductVariant.objects.create(product=product, color=color, sku='DEMO-1', price=1, stock=2)
        report = self.report()
        self.assertIn('missing_active_variants', report['products'][0]['issues'])
        color.is_active = True
        color.save()
        variant.reserved_stock = 2
        variant.save()
        report = self.report()
        self.assertNotIn('missing_active_variants', report['products'][0]['issues'])
        self.assertIn('missing_available_stock', report['products'][0]['issues'])
        product.category.is_active = False
        product.category.save()
        self.assertEqual(self.report()['counts']['public_products'], 0)

    def test_invalid_stored_content_is_not_reported_as_published(self):
        SiteSetting.objects.create(key='storefront_content', value={'unknown': 'private-value'})
        self.assertIn('missing_published_storefront_content', self.report()['issues'])

    def test_persian_material_and_dimensions_match_storefront_contract(self):
        self.product(description='Valid', specifications={'جنس': 'چرم', 'ابعاد': '۲۰ در ۳۰ سانتی‌متر'})
        issues = self.report()['products'][0]['issues']
        self.assertNotIn('missing_material', issues)
        self.assertNotIn('missing_dimensions', issues)
