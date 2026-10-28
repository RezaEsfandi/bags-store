import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Category

categories_data = [
    {'name': 'لباس پسرانه', 'slug': 'boys-clothing', 'description': 'انواع لباس پسرانه'},
    {'name': 'لباس دخترانه', 'slug': 'girls-clothing', 'description': 'انواع لباس دخترانه'},
    {'name': 'کفش', 'slug': 'shoes', 'description': 'کفش کودک و نوجوان'},
    {'name': 'اکسسوری', 'slug': 'accessories', 'description': 'لوازم جانبی و اکسسوری'},
]

for cat_data in categories_data:
    category, created = Category.objects.get_or_create(
        slug=cat_data['slug'],
        defaults={
            'name': cat_data['name'],
            'description': cat_data['description'],
            'is_active': True
        }
    )
    if created:
        print(f'✅ Created category: {category.name}')
    else:
        print(f'ℹ️  Category already exists: {category.name}')

print(f'\nTotal categories: {Category.objects.count()}')
