"""Import the original LILA catalog once without overwriting shop edits."""
import json
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from orders.models import Coupon, ShippingMethod
from products.models import Brand, Category, Color, Product, ProductImage, ProductVariant


class Command(BaseCommand):
    help = 'Import 24 LILA products and local photographs. DEBUG only; existing records are preserved.'

    def add_arguments(self, parser):
        parser.add_argument('--create-admin', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('LILA development data is disabled in production.')
        catalog = json.loads((settings.BASE_DIR / 'products/fixtures/lila-catalog.json').read_text(encoding='utf-8'))
        from accounts.models import SiteSetting
        from accounts.storefront import SETTING_KEY, validate_content
        content = validate_content(json.loads((settings.BASE_DIR / 'products/fixtures/lila-storefront.json').read_text(encoding='utf-8')))
        assets = settings.BASE_DIR.parent / 'frontend/public/images/lila'
        # Validate every source before writing any rows or files.
        for entry in catalog['products']:
            for image in entry['images']:
                filename = image.rsplit('/', 1)[-1]
                if not (assets / filename).is_file():
                    raise CommandError(f'LILA asset is missing: {filename}')
        # An explicit publication, even a partial legacy object, belongs to the
        # merchant. Seed defaults only when no publication record exists.
        SiteSetting.objects.get_or_create(key=SETTING_KEY, defaults={'value': content})
        brand, _ = Brand.objects.get_or_create(slug='lila', defaults={
            'name': catalog['brand']['name'], 'description': catalog['brand']['description']})
        categories = {item['id']: Category.objects.get_or_create(slug=item['id'], defaults={
            'name': item['name'], 'order': index})[0] for index, item in enumerate(catalog['categories'])}
        colors = {item['id']: Color.objects.get_or_create(name=item['name'], defaults={
            'hex_code': item['hex'], 'order': index})[0] for index, item in enumerate(catalog['palette'])}
        created_count = 0
        for entry in catalog['products']:
            product, created = Product.objects.get_or_create(slug=entry['slug'], defaults={
                'name': entry['name'], 'category': categories[entry['category']], 'brand': brand,
                'base_price': entry['price'], 'description': entry['description'],
                'short_description': entry['description'][:500], 'is_featured': entry.get('trending', False),
                'specifications': {'material': entry['material'], 'dimensions': entry['dimensions'],
                                   'is_new': entry.get('isNew', False), 'lila_id': entry['id']},
            })
            if not created:
                continue
            created_count += 1
            for option in entry['colors']:
                ProductVariant.objects.create(product=product, color=colors[option['id']],
                    sku=f"LILA-{entry['slug'].upper()}-{option['id'].upper()}",
                    price=entry['price'], compare_at_price=entry.get('originalPrice'), stock=option['stock'])
            for index, source in enumerate(entry['images']):
                filename = source.rsplit('/', 1)[-1]
                with (assets / filename).open('rb') as photo:
                    ProductImage.objects.create(product=product, image=File(photo, name=f'lila-{filename}'),
                        alt_text=entry['name'], order=index, is_primary=index == 0)
        if not ShippingMethod.objects.exists():
            ShippingMethod.objects.create(name='ارسال استاندارد', base_cost=50000, free_shipping_threshold=2500000,
                                          estimated_days_min=3, estimated_days_max=5)
        now = timezone.now()
        Coupon.objects.get_or_create(code='DEMO10', defaults={'description': 'تخفیف آزمایشی',
            'discount_type': 'percentage', 'discount_value': 10, 'valid_from': now,
            'valid_until': now + timedelta(days=365), 'usage_limit_per_user': 100})
        if options['create_admin']:
            users = get_user_model().objects
            if not users.filter(email='demo-admin@example.test').exists():
                if users.filter(mobile='09999999999').exists():
                    raise CommandError('Demo identity conflicts with an existing account; no account was changed.')
                password = secrets.token_urlsafe(24)
                users.create_superuser(mobile='09999999999', email='demo-admin@example.test',
                                       password=password, full_name='مدیر نمایشی')
                access = settings.BASE_DIR.parent / '.local/demo-access.json'
                access.parent.mkdir(parents=True, exist_ok=True)
                access.write_text(json.dumps({'email': 'demo-admin@example.test', 'password': password}), encoding='utf-8')
                access.chmod(0o600)
                self.stdout.write('Demo administrator credentials saved in private .local/demo-access.json')
        self.stdout.write(self.style.SUCCESS(f'LILA catalog ready: {created_count} products added; existing records preserved.'))
