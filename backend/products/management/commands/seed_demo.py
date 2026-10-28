"""Create a replaceable local demonstration without resetting edited data."""
import json
import secrets
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from orders.models import Coupon, ShippingMethod
from products.models import Brand, Category, Color, Product, ProductImage, ProductVariant, Size


class Command(BaseCommand):
    help = 'Seed local demonstration catalog. Disabled when DEBUG=False.'

    def add_arguments(self, parser):
        parser.add_argument('--hide-existing', action='store_true', help='Reversibly hide non-demo catalog entries.')
        parser.add_argument('--create-admin', action='store_true', help='Create a local demo admin; save generated credentials in .local.')

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Demonstration data can only be seeded with DEBUG=True.')
        if settings.STORE_PROFILE['preset'] != 'kids':
            if options['hide_existing']:
                raise CommandError('Use the admin panel to hide existing catalog entries in generic stores.')
            from django.core.management import call_command
            return call_command('seed_store_demo', create_admin=options['create_admin'])
        assets = settings.BASE_DIR.parent / 'frontend' / 'public' / 'images' / 'storefront'
        definitions = [
            ('baby', 'نوزادی', 'category-baby.png', ['ست نوزادی پنبه‌ای', 'سرهمی نرم نوزاد']),
            ('girls', 'دخترانه', 'category-girls.png', ['پیراهن گلدار دخترانه', 'ست روزمره دخترانه']),
            ('boys', 'پسرانه', 'category-boys.png', ['ست تابستانی پسرانه', 'پیراهن کتان پسرانه']),
            ('sleepwear', 'خواب و راحتی', 'category-sleepwear.png', ['لباس راحتی کودک', 'ست خواب لطیف']),
            ('girls-dress', 'لباس مجلسی', 'category-girls.png', ['پیراهن مهمانی کودک', 'پیراهن مجلسی گلدار']),
            ('accessories', 'اکسسوری کودک', 'seasonal-collection.png', ['کلاه کودک', 'کیف کوچک کودک']),
        ]
        for _, _, asset, _ in definitions:
            if not (assets / asset).is_file():
                raise CommandError(f'Demo asset is missing: {asset}')
        brand, _ = Brand.objects.get_or_create(slug='demo-koochooloo', defaults={'name': 'دنیای کوچولو · نمونه'})
        colors = [Color.objects.get_or_create(name=name, hex_code=code)[0] for name, code in [('کرم', '#eadac7'), ('صورتی ملایم', '#e6a0a4')]]
        sizes = [Size.objects.get_or_create(name=name, defaults={'order': index})[0] for index, name in enumerate(['۲ تا ۳ سال', '۴ تا ۵ سال'])]
        category_ids, product_ids = [], []
        for group_index, (slug, name, asset, names) in enumerate(definitions):
            parent = Category.objects.filter(slug='girls').first() if slug == 'girls-dress' else None
            category, _ = Category.objects.get_or_create(slug=slug, defaults={'name': name, 'parent': parent})
            category_ids.append(category.pk)
            for index, product_name in enumerate(names):
                price = 180000 + group_index * 45000 + index * 25000
                product, created = Product.objects.get_or_create(slug=f'demo-{slug}-{index + 1}', defaults={
                    'name': f'{product_name} (نمونه)', 'category': category, 'brand': brand,
                    'description': 'محصول نمایشی برای آزمون امکانات فروشگاه. تصویر صرفاً نمونهٔ سبک و فضای کالکشن است و تصویر کالای واقعی نیست. اطلاعات، سایز و موجودی پیش از فروش واقعی جایگزین شوند.',
                    'short_description': 'کالای تستی · تصویر نمایشی · قابل ویرایش از پنل مدیریت',
                    'gender': 'unisex', 'age_group': 'toddler', 'base_price': price,
                    'is_featured': True, 'is_active': True,
                })
                product_ids.append(product.pk)
                if created:
                    for variant_index, size in enumerate(sizes):
                        ProductVariant.objects.create(product=product, size=size, color=colors[variant_index],
                            sku=f'DEMO-{slug.upper()}-{index + 1}-{variant_index + 1}', price=price + variant_index * 20000,
                            compare_at_price=price + 80000 if index == 0 else None, stock=12)
                if not product.images.exists():
                    with (assets / asset).open('rb') as image:
                        ProductImage.objects.create(product=product, image=File(image, name=f'demo-{slug}.png'),
                                                    alt_text=f'تصویر نمایشی {product_name}', is_primary=True)
        if not ShippingMethod.objects.filter(is_active=True).exists():
            ShippingMethod.objects.get_or_create(name='ارسال استاندارد (نمونه)', defaults={
                'base_cost': 50000, 'free_shipping_threshold': 499000, 'estimated_days_min': 3,
                'estimated_days_max': 5, 'description': 'شرایط نمونه؛ قابل تغییر از تنظیمات مدیریت',
            })
        now = timezone.now()
        Coupon.objects.get_or_create(code='DEMO10', defaults={
            'description': '۱۰ درصد تخفیف نمونه', 'discount_type': 'percentage', 'discount_value': 10,
            'valid_from': now, 'valid_until': now + timedelta(days=365), 'usage_limit_per_user': 100,
        })
        if options['hide_existing']:
            Product.objects.exclude(pk__in=product_ids).update(is_active=False)
            Category.objects.exclude(pk__in=category_ids).update(is_active=False)
        if options['create_admin']:
            User = get_user_model()
            if not User.objects.filter(email='demo-admin@example.test').exists():
                if User.objects.filter(mobile='09999999999').exists():
                    raise CommandError('Demo admin mobile already exists; no account was changed.')
                password = secrets.token_urlsafe(18)
                User.objects.create_superuser(mobile='09999999999', email='demo-admin@example.test',
                                              password=password, full_name='مدیر نمایشی')
                access_file = settings.BASE_DIR.parent / '.local' / 'demo-access.json'
                access_file.parent.mkdir(parents=True, exist_ok=True)
                access_file.write_text(json.dumps({'email': 'demo-admin@example.test', 'password': password}, indent=2), encoding='utf-8')
                self.stdout.write(f'Demo admin access saved locally: {access_file}')
        self.stdout.write(self.style.SUCCESS('12 labelled demo products, shipping and DEMO10 coupon are ready. Existing inventory was preserved.'))
