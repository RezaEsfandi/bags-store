"""Read-only merchant content audit; emits identifiers and issue codes only."""
import json

from django.core.management.base import BaseCommand, CommandError
from rest_framework.exceptions import ValidationError

from accounts.models import SiteSetting
from accounts.storefront import DEFAULT_CONTENT, SETTING_KEY, validate_content
from orders.models import ShippingMethod
from products.models import Product


def nonblank(value):
    return isinstance(value, str) and bool(value.strip())


def launch_report():
    products = []
    public_count = 0
    demo_count = 0
    queryset = Product.objects.filter(is_active=True).select_related('category__parent', 'brand').prefetch_related(
        'images', 'variants__size', 'variants__color').order_by('pk')
    for product in queryset:
        if not product.is_publicly_available:
            continue
        public_count += 1
        issues = []
        specs = product.specifications if isinstance(product.specifications, dict) else {}
        variants = list(product.variants.all())
        active = [variant for variant in variants if variant.is_purchasable]
        if not any(image.image for image in product.images.all()):
            issues.append('missing_photo')
        if not nonblank(product.description):
            issues.append('missing_description')
        for field, translated in [('material', 'جنس'), ('dimensions', 'ابعاد')]:
            if not nonblank(specs.get(translated) or specs.get(field)):
                issues.append('missing_' + field)
        if not active:
            issues.append('missing_active_variants')
        if product.base_price <= 0 or not active or any(variant.price <= 0 for variant in active):
            issues.append('missing_positive_price')
        if not any(variant.available_stock > 0 for variant in active):
            issues.append('missing_available_stock')
        if 'lila_id' in specs or any(variant.sku.upper().startswith(('LILA-', 'DEMO-')) for variant in variants):
            issues.append('demo_product')
            demo_count += 1
        if issues:
            products.append({'id': product.pk, 'slug': product.slug, 'issues': issues})

    issues = []
    stored = SiteSetting.objects.filter(key=SETTING_KEY).values_list('value', flat=True).first()
    content = DEFAULT_CONTENT
    if stored is None:
        issues.append('missing_published_storefront_content')
    else:
        try:
            content = validate_content(stored)
        except ValidationError:
            issues.append('missing_published_storefront_content')
    for field in ['phone', 'mobile', 'email', 'address', 'hours']:
        value = content['contact'].get(field)
        if not nonblank(value) or value == DEFAULT_CONTENT['contact'].get(field):
            issues.append('missing_contact.' + field)
    for policy in ['shipping', 'returns', 'privacy']:
        page = content['pages'][policy]
        body = (page['description'], page['sections'])
        default = DEFAULT_CONTENT['pages'][policy]
        if not page['enabled'] or not (nonblank(page['description']) or any(nonblank(section['body']) for section in page['sections'])):
            issues.append('missing_policy.' + policy)
        elif body == (default['description'], default['sections']):
            issues.append('default_policy.' + policy)
    shipping_count = ShippingMethod.objects.filter(is_active=True).count()
    if not shipping_count:
        issues.append('missing_active_shipping_method')
    blocker_count = len(issues) + sum(len(product['issues']) for product in products)
    return {'schema_version': 1, 'ready': blocker_count == 0, 'blocker_count': blocker_count,
            'counts': {'public_products': public_count, 'products_with_issues': len(products),
                       'demo_products': demo_count, 'active_shipping_methods': shipping_count},
            'issues': issues, 'products': products}


class Command(BaseCommand):
    help = 'Audit merchant content without changing products, stock, publication, or settings.'

    def add_arguments(self, parser):
        parser.add_argument('--json', action='store_true', help='Emit a JSON report on stdout.')
        parser.add_argument('--strict', action='store_true', help='Exit nonzero when any blocker is present.')

    def handle(self, *args, **options):
        report = launch_report()
        if options['json']:
            self.stdout.write(json.dumps(report, ensure_ascii=False, sort_keys=True))
        else:
            self.stdout.write(f"Launch content: {'ready' if report['ready'] else 'blocked'}; {report['blocker_count']} issues")
            self.stdout.write(json.dumps(report['counts'], sort_keys=True))
            for issue in report['issues']:
                self.stdout.write(issue)
            for product in report['products']:
                self.stdout.write(f"Product {product['id']} ({product['slug']}): {', '.join(product['issues'])}")
        if options['strict'] and report['blocker_count']:
            raise CommandError('Merchant content blockers remain.', returncode=1)
