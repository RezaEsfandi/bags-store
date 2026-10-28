"""Small replaceable catalog for a standalone generic or bags project."""
import json
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from orders.models import Coupon, ShippingMethod
from products.models import Category, Color, Product, ProductVariant


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('--create-admin', action='store_true')

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Demonstration data is disabled in production.')
        bags = settings.STORE_PROFILE['preset'] == 'bags'
        categories = [('shoulder', 'کیف دوشی'), ('handbag', 'کیف دستی'), ('evening', 'کیف مجلسی')] if bags else [('general', 'محصولات')]
        color, _ = Color.objects.get_or_create(name='مشکی', defaults={'hex_code': '#000000'})
        for group_index, (slug, label) in enumerate(categories):
            category, _ = Category.objects.get_or_create(slug=slug, defaults={'name': label})
            for index in range(2):
                price = 450000 + group_index * 100000 + index * 50000
                product, created = Product.objects.get_or_create(slug=f'demo-{slug}-{index+1}', defaults={
                    'name': f'{label} {index+1} (نمونه)', 'category': category, 'base_price': price,
                    'description': 'محصول نمایشی برای آزمون فروشگاه. تصویر، قیمت، موجودی و مشخصات پیش از فروش واقعی تکمیل شوند.',
                    'short_description': 'کالای نمونه · قابل ویرایش از پنل مدیریت', 'is_featured': True,
                    'specifications': {'جنس': 'مشخصات نمونه', 'کاربرد': 'روزمره'} if bags else {'ویژگی': 'مقدار نمونه'},
                })
                if created:
                    ProductVariant.objects.create(product=product, color=color if index == 0 else None,
                        sku=f'DEMO-{slug.upper()}-{index+1}', price=price, stock=12)
        if not ShippingMethod.objects.filter(is_active=True).exists():
            ShippingMethod.objects.create(name='ارسال نمونه', base_cost=50000, estimated_days_min=3, estimated_days_max=5)
        now = timezone.now()
        Coupon.objects.get_or_create(code='DEMO10', defaults={'description': 'تخفیف نمونه', 'discount_type': 'percentage',
            'discount_value': 10, 'valid_from': now, 'valid_until': now+timedelta(days=365), 'usage_limit_per_user': 100})
        if options['create_admin']:
            users = get_user_model().objects
            if not users.filter(email='demo-admin@example.test').exists():
                if users.filter(mobile='09999999999').exists():
                    raise CommandError('Demo identity conflicts with an existing account; no account was changed.')
                password = secrets.token_urlsafe(24)
                users.create_superuser(mobile='09999999999', email='demo-admin@example.test', password=password, full_name='مدیر نمایشی')
                path = settings.BASE_DIR.parent / '.local/demo-access.json'
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(json.dumps({'email': 'demo-admin@example.test', 'password': password}), encoding='utf-8')
                path.chmod(0o600)
                self.stdout.write('Demo administrator credentials saved in private .local/demo-access.json')
        self.stdout.write('Demo catalog is ready; existing edits and inventory were preserved.')
