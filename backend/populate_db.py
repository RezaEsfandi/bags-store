"""
Script to populate database with test data
Run: python manage.py shell < populate_db.py
Or: python populate_db.py (after setup)
"""

import os
import django
import random
from datetime import timedelta
from django.utils import timezone

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from accounts.models import User, Address
from products.models import Category, Brand, Color, Size, Product, ProductVariant, ProductImage
from orders.models import Order, OrderItem, Cart, CartItem
from reviews.models import Review
from payments.models import Payment

def create_users():
    """Create test users"""
    print("Creating users...")
    users = []
    
    # Create regular users
    for i in range(1, 11):
        mobile = f'0912345{i:04d}'
        user, created = User.objects.get_or_create(
            mobile=mobile,
            defaults={
                'full_name': f'کاربر تست {i}',
                'email': f'user{i}@test.com',
                'is_active': True
            }
        )
        if created:
            user.set_password('test123')
            user.save()
            users.append(user)
            print(f"  ✓ Created user: {mobile}")
    
    return users or list(User.objects.filter(mobile__startswith='091234'))


def create_addresses(users):
    """Create addresses for users"""
    print("Creating addresses...")
    addresses = []
    provinces = ['تهران', 'اصفهان', 'شیراز', 'مشهد', 'تبریز']
    
    for user in users[:5]:
        for j in range(1, 3):
            address, created = Address.objects.get_or_create(
                user=user,
                title=f'آدرس {j}',
                defaults={
                    'full_name': user.full_name,
                    'mobile': user.mobile,
                    'province': random.choice(provinces),
                    'city': 'شهر تست',
                    'address': f'خیابان تست {j}, پلاک {random.randint(1, 100)}',
                    'postal_code': f'{random.randint(1000000000, 9999999999)}',
                    'is_default': j == 1
                }
            )
            if created:
                addresses.append(address)
                print(f"  ✓ Created address for {user.mobile}")
    
    return addresses


def create_categories():
    """Create product categories"""
    print("Creating categories...")
    categories = []
    
    cat_data = [
        {'name': 'پسرانه', 'slug': 'boys', 'icon': None},
        {'name': 'دخترانه', 'slug': 'girls', 'icon': None},
        {'name': 'نوزاد', 'slug': 'baby', 'icon': None},
    ]
    
    for data in cat_data:
        cat, created = Category.objects.get_or_create(
            slug=data['slug'],
            defaults={
                'name': data['name'],
                'is_active': True
            }
        )
        if created:
            categories.append(cat)
            print(f"  ✓ Created category: {data['name']}")
    
    # Create subcategories
    boys = Category.objects.get(slug='boys')
    girls = Category.objects.get(slug='girls')
    
    sub_cats = [
        {'name': 'تی‌شرت', 'slug': 'boys-tshirt', 'parent': boys},
        {'name': 'شلوار', 'slug': 'boys-pants', 'parent': boys},
        {'name': 'کفش', 'slug': 'boys-shoes', 'parent': boys},
        {'name': 'پیراهن', 'slug': 'girls-dress', 'parent': girls},
        {'name': 'دامن', 'slug': 'girls-skirt', 'parent': girls},
        {'name': 'مانتو', 'slug': 'girls-coat', 'parent': girls},
    ]
    
    for data in sub_cats:
        cat, created = Category.objects.get_or_create(
            slug=data['slug'],
            defaults={
                'name': data['name'],
                'parent': data['parent'],
                'is_active': True
            }
        )
        if created:
            categories.append(cat)
            print(f"  ✓ Created subcategory: {data['name']}")
    
    return Category.objects.all()


def create_brands():
    """Create brands"""
    print("Creating brands...")
    brands = []
    
    brand_data = [
        {'name': 'بچه گانه ایران', 'slug': 'iran-kids'},
        {'name': 'کوچولو', 'slug': 'koochoolo'},
        {'name': 'بامبینو', 'slug': 'bambino'},
        {'name': 'کیدز استایل', 'slug': 'kids-style'},
        {'name': 'مینی مد', 'slug': 'mini-mod'},
    ]
    
    for data in brand_data:
        brand, created = Brand.objects.get_or_create(
            slug=data['slug'],
            defaults={
                'name': data['name'],
                'is_active': True
            }
        )
        if created:
            brands.append(brand)
            print(f"  ✓ Created brand: {data['name']}")
    
    return Brand.objects.all()


def create_colors():
    """Create colors"""
    print("Creating colors...")
    colors = []
    
    color_data = [
        {'name': 'قرمز', 'code': '#FF0000'},
        {'name': 'آبی', 'code': '#0000FF'},
        {'name': 'سبز', 'code': '#00FF00'},
        {'name': 'زرد', 'code': '#FFFF00'},
        {'name': 'سفید', 'code': '#FFFFFF'},
        {'name': 'مشکی', 'code': '#000000'},
        {'name': 'صورتی', 'code': '#FFC0CB'},
        {'name': 'نارنجی', 'code': '#FFA500'},
    ]
    
    for data in color_data:
        color, created = Color.objects.get_or_create(
            name=data['name'],
            defaults={'hex_code': data['code']}
        )
        if created:
            colors.append(color)
            print(f"  ✓ Created color: {data['name']}")
    
    return Color.objects.all()


def create_sizes():
    """Create sizes"""
    print("Creating sizes...")
    sizes = []
    
    size_data = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
    
    for i, size_name in enumerate(size_data, 1):
        size, created = Size.objects.get_or_create(
            name=size_name,
            defaults={'order': i * 10}
        )
        if created:
            sizes.append(size)
            print(f"  ✓ Created size: {size_name}")
    
    return Size.objects.all()


def create_products(categories, brands):
    """Create products"""
    print("Creating products...")
    products = []
    
    product_templates = [
        {
            'name': 'تی‌شرت پسرانه طرح دایناسور',
            'description': 'تی‌شرت پسرانه با طرح دایناسور، جنس پنبه، مناسب برای فصل بهار و تابستان',
            'category_slug': 'boys-tshirt',
            'base_price': 150000,
        },
        {
            'name': 'شلوار جین پسرانه',
            'description': 'شلوار جین پسرانه، جنس لی کشسان، راحت و مقاوم',
            'category_slug': 'boys-pants',
            'base_price': 280000,
        },
        {
            'name': 'کفش ورزشی پسرانه',
            'description': 'کفش ورزشی پسرانه با کیفیت عالی، مناسب برای بازی و ورزش',
            'category_slug': 'boys-shoes',
            'base_price': 450000,
        },
        {
            'name': 'پیراهن دخترانه گلدار',
            'description': 'پیراهن دخترانه با طرح گل‌های رنگارنگ، مناسب برای مهمانی',
            'category_slug': 'girls-dress',
            'base_price': 320000,
        },
        {
            'name': 'دامن چهارخونه دخترانه',
            'description': 'دامن چهارخونه دخترانه، شیک و راحت',
            'category_slug': 'girls-skirt',
            'base_price': 180000,
        },
        {
            'name': 'مانتو دخترانه',
            'description': 'مانتو دخترانه با طراحی مدرن و جنس عالی',
            'category_slug': 'girls-coat',
            'base_price': 380000,
        },
        {
            'name': 'تی‌شرت پسرانه ساده',
            'description': 'تی‌شرت پسرانه تک رنگ، مناسب برای استفاده روزمره',
            'category_slug': 'boys-tshirt',
            'base_price': 120000,
        },
        {
            'name': 'پیراهن توری دخترانه',
            'description': 'پیراهن توری دخترانه، ظریف و زیبا',
            'category_slug': 'girls-dress',
            'base_price': 420000,
        },
        {
            'name': 'شلوار اسلش پسرانه',
            'description': 'شلوار اسلش پسرانه، مناسب برای ورزش و تفریح',
            'category_slug': 'boys-pants',
            'base_price': 220000,
        },
        {
            'name': 'تی‌شرت پسرانه طرح ماشین',
            'description': 'تی‌شرت پسرانه با طرح ماشین مسابقه',
            'category_slug': 'boys-tshirt',
            'base_price': 145000,
        },
    ]
    
    for template in product_templates:
        category = Category.objects.get(slug=template['category_slug'])
        brand = random.choice(brands)
        
        slug = template['name'].replace(' ', '-').replace('‌', '-')
        
        product, created = Product.objects.get_or_create(
            slug=slug,
            defaults={
                'name': template['name'],
                'description': template['description'],
                'category': category,
                'brand': brand,
                'base_price': template['base_price'],
                'is_active': True,
                'is_featured': random.choice([True, False]),
                'meta_title': template['name'],
                'meta_description': template['description'][:160],
            }
        )
        
        if created:
            products.append(product)
            print(f"  ✓ Created product: {template['name']}")
    
    return Product.objects.all()


def create_product_variants(products, colors, sizes):
    """Create product variants"""
    print("Creating product variants...")
    variants = []
    
    # Check if variants already exist
    existing_count = ProductVariant.objects.count()
    if existing_count > 0:
        print(f"  Skipping - {existing_count} variants already exist")
        return list(ProductVariant.objects.all())
    
    variant_counter = 1
    
    for product in products:
        # Select random colors and sizes
        product_colors = random.sample(list(colors), min(3, len(colors)))
        product_sizes = random.sample(list(sizes), min(4, len(sizes)))
        
        for color in product_colors:
            for size in product_sizes:
                sku = f"SKU{variant_counter:06d}"
                variant_counter += 1
                
                # Calculate price with adjustment
                price = product.base_price + random.choice([0, 10000, 20000, -10000])
                
                try:
                    variant = ProductVariant.objects.create(
                        product=product,
                        color=color,
                        size=size,
                        sku=sku,
                        price=price,
                        stock=random.randint(5, 50),
                        is_active=True
                    )
                    variants.append(variant)
                except Exception as e:
                    print(f"  Warning: Could not create variant {sku}: {e}")
                    continue
                
                if created:
                    variants.append(variant)
    
    print(f"  ✓ Created {len(variants)} product variants")
    return variants


def create_orders(users, products):
    """Create test orders"""
    print("Creating orders...")
    orders = []
    
    addresses = list(Address.objects.all())
    if not addresses:
        print("  Skipping - No addresses found")
        return []
    
    for i, user in enumerate(users[:5], 1):
        address = random.choice(addresses)
        
        order, created = Order.objects.get_or_create(
            order_number=f'ORD-TEST-{i:05d}',
            defaults={
                'user': user,
                'status': random.choice(['pending', 'processing', 'shipped', 'delivered']),
                'shipping_full_name': address.full_name,
                'shipping_mobile': address.mobile,
                'shipping_address': address.address,
                'shipping_city': address.city,
                'shipping_province': address.province,
                'shipping_postal_code': address.postal_code,
                'subtotal': 0,
                'total': 0,
                'shipping_cost': 30000,
            }
        )
        
        if created:
            # Add order items
            subtotal = 0
            selected_products = random.sample(list(products), min(3, len(products)))
            
            for product in selected_products:
                variant = product.variants.first()
                if variant:
                    quantity = random.randint(1, 3)
                    price = variant.price
                    
                    OrderItem.objects.create(
                        order=order,
                        variant=variant,
                        product_name=product.name,
                        size_name=variant.size.name,
                        color_name=variant.color.name,
                        sku=variant.sku,
                        quantity=quantity,
                        price=price,
                        subtotal=price * quantity
                    )
                    subtotal += price * quantity
            
            order.subtotal = subtotal
            order.total = subtotal + order.shipping_cost
            order.save()
            
            # Create payment
            Payment.objects.create(
                user=user,
                order=order,
                amount=order.total,
                gateway='zarinpal',
                status=random.choice(['pending', 'success', 'failed']),
                authority=f'AUTH{random.randint(100000, 999999)}',
                ref_id=f'REF{random.randint(100000, 999999)}'
            )
            
            orders.append(order)
            print(f"  ✓ Created order: {order.order_number}")
    
    return orders


def create_reviews(users, products):
    """Create product reviews"""
    print("Creating reviews...")
    reviews = []
    
    review_texts = [
        ('عالی', 'محصول عالی، کیفیت خوب و قیمت مناسب'),
        ('راضی هستم', 'خیلی راضی هستم، دقیقا مثل عکس بود'),
        ('خوب بود', 'جنس خوبی داره ولی سایز کوچیک میاد'),
        ('پسندیدم', 'پسرم خیلی دوست داشت'),
        ('متوسط', 'کیفیت متوسط، قیمت بالا'),
        ('توصیه میکنم', 'عالی بود، حتما دوباره سفارش میدم'),
        ('خوشگل بود', 'خیلی خوشگل و باکیفیت بود'),
        ('زیبا', 'رنگش خیلی قشنگ بود'),
    ]
    
    for i in range(15):
        user = random.choice(users)
        product = random.choice(products)
        
        # Check if review exists
        if not Review.objects.filter(user=user, product=product).exists():
            title, comment = random.choice(review_texts)
            review, created = Review.objects.get_or_create(
                user=user,
                product=product,
                defaults={
                    'rating': random.randint(3, 5),
                    'title': title,
                    'comment': comment,
                    'is_approved': True,
                    'quality_rating': random.randint(3, 5),
                    'value_rating': random.randint(3, 5),
                }
            )
            
            if created:
                reviews.append(review)
    
    print(f"  ✓ Created {len(reviews)} reviews")
    return reviews


def main():
    """Main function to populate database"""
    print("\n" + "="*50)
    print("  POPULATING DATABASE WITH TEST DATA")
    print("="*50 + "\n")
    
    # Create data in order
    users = create_users()
    addresses = create_addresses(users)
    categories = create_categories()
    brands = create_brands()
    colors = create_colors()
    sizes = create_sizes()
    products = create_products(categories, brands)
    variants = create_product_variants(products, colors, sizes)
    orders = create_orders(users, products)
    reviews = create_reviews(users, products)
    
    # Summary
    print("\n" + "="*50)
    print("  SUMMARY")
    print("="*50)
    print(f"  Users:            {User.objects.count()}")
    print(f"  Addresses:        {Address.objects.count()}")
    print(f"  Categories:       {Category.objects.count()}")
    print(f"  Brands:           {Brand.objects.count()}")
    print(f"  Colors:           {Color.objects.count()}")
    print(f"  Sizes:            {Size.objects.count()}")
    print(f"  Products:         {Product.objects.count()}")
    print(f"  Product Variants: {ProductVariant.objects.count()}")
    print(f"  Orders:           {Order.objects.count()}")
    print(f"  Reviews:          {Review.objects.count()}")
    print("="*50 + "\n")
    print("✓ Database populated successfully!\n")


if __name__ == '__main__':
    main()
