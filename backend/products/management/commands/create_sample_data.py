from django.core.management.base import BaseCommand
from products.models import Category, Brand, Size, Color, Product, ProductVariant
from orders.models import Order, OrderItem
from accounts.models import User
from decimal import Decimal
from django.utils import timezone
import random

class Command(BaseCommand):
    help = 'Create sample data for testing'

    def handle(self, *args, **kwargs):
        self.stdout.write('Creating sample data...')

        # Create categories
        categories = []
        for cat_name in ['پسرانه', 'دخترانه', 'نوزادی', 'ورزشی']:
            cat, created = Category.objects.get_or_create(
                name=cat_name,
                slug=cat_name.replace(' ', '-'),
                defaults={'description': f'محصولات {cat_name}'}
            )
            categories.append(cat)
            if created:
                self.stdout.write(f'Created category: {cat_name}')

        # Create brands
        brands = []
        for brand_name in ['برند A', 'برند B', 'برند C']:
            brand, created = Brand.objects.get_or_create(
                name=brand_name,
                slug=brand_name.replace(' ', '-'),
                defaults={'description': f'محصولات {brand_name}'}
            )
            brands.append(brand)
            if created:
                self.stdout.write(f'Created brand: {brand_name}')

        # Create sizes
        sizes = []
        for size_name in ['S', 'M', 'L', 'XL', '2XL']:
            size, created = Size.objects.get_or_create(
                name=size_name,
                defaults={'order': len(sizes)}
            )
            sizes.append(size)
            if created:
                self.stdout.write(f'Created size: {size_name}')

        # Create colors
        colors = []
        color_data = [
            ('قرمز', '#FF0000'),
            ('آبی', '#0000FF'),
            ('سبز', '#00FF00'),
            ('زرد', '#FFFF00'),
            ('سفید', '#FFFFFF'),
            ('مشکی', '#000000'),
        ]
        for color_name, color_code in color_data:
            color, created = Color.objects.get_or_create(
                name=color_name,
                defaults={'hex_code': color_code}
            )
            colors.append(color)
            if created:
                self.stdout.write(f'Created color: {color_name}')

        # Create products
        products = []
        product_names = [
            'تی‌شرت پسرانه آبی',
            'پیراهن دخترانه گلدار',
            'شلوار جین پسرانه',
            'دامن دخترانه',
            'سویشرت ورزشی',
            'کت تابستانی',
            'شلوارک ورزشی',
            'پیراهن مجلسی پسرانه',
            'لباس مجلسی دخترانه',
            'کاپشن زمستانی',
        ]

        for i, product_name in enumerate(product_names):
            category = random.choice(categories)
            brand = random.choice(brands) if random.random() > 0.3 else None
            
            product, created = Product.objects.get_or_create(
                name=product_name,
                defaults={
                    'category': category,
                    'brand': brand,
                    'description': f'توضیحات {product_name}',
                    'short_description': f'خلاصه {product_name}',
                    'base_price': Decimal(random.randint(100000, 500000)),
                    'age_group': random.choice(['newborn', 'infant', 'toddler', 'preschool', 'grade_school']),
                    'gender': random.choice(['boy', 'girl', 'unisex']),
                    'is_featured': random.random() > 0.7,
                    'is_active': True,
                }
            )
            
            if created:
                products.append(product)
                self.stdout.write(f'Created product: {product_name}')
                
                # Create variants for this product
                for _ in range(random.randint(2, 4)):
                    size = random.choice(sizes)
                    color = random.choice(colors)
                    
                    variant, created = ProductVariant.objects.get_or_create(
                        product=product,
                        size=size,
                        color=color,
                        defaults={
                            'stock': random.randint(0, 50),
                            'price': product.base_price * Decimal(random.uniform(0.9, 1.1)),
                            'sku': f'SKU-{product.id}-{size.name}-{color.name}',
                        }
                    )

        # Create test user
        user, created = User.objects.get_or_create(
            mobile='09123456789',
            defaults={
                'full_name': 'علی احمدی',
                'email': 'test@example.com',
            }
        )
        if created:
            self.stdout.write('Created test user')

        # Create orders
        for i in range(10):
            total_amount = Decimal(random.randint(200000, 1000000))
            order = Order.objects.create(
                user=user,
                order_number=f'ORD-{timezone.now().strftime("%Y%m%d")}-{random.randint(1000, 9999)}',
                shipping_full_name=user.full_name or 'مشتری تستی',
                shipping_mobile=user.mobile,
                shipping_province='تهران',
                shipping_city='تهران',
                shipping_address=f'خیابان ولیعصر، پلاک {random.randint(1, 500)}',
                shipping_postal_code=f'{random.randint(1000000000, 9999999999)}',
                subtotal=total_amount,
                shipping_cost=Decimal(30000),
                tax=Decimal(0),
                discount=Decimal(0),
                total=total_amount + Decimal(30000),
                status=random.choice(['pending', 'paid', 'processing', 'shipped', 'delivered']),
                created_at=timezone.now() - timezone.timedelta(days=random.randint(0, 30))
            )
            
            self.stdout.write(f'Created order: {order.order_number}')
            
            # Add order items
            if products:
                num_items = random.randint(1, min(3, len(products)))
                selected_products = random.sample(products, num_items)
                
                for product in selected_products:
                    variant = product.variants.first()
                    if variant:
                        OrderItem.objects.create(
                            order=order,
                            product=product,
                            variant=variant,
                            quantity=random.randint(1, 3),
                            price=variant.price,
                        )

        self.stdout.write(self.style.SUCCESS('Successfully created sample data!'))
