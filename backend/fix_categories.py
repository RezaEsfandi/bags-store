# -*- coding: utf-8 -*-
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Category

# Update existing categories with proper names (keeping the slug as is)
categories_mapping = {
    'boys-clothing': {'name': 'پسرانه', 'description': 'لباس پسرانه'},
    'girls-clothing': {'name': 'دخترانه', 'description': 'لباس دخترانه'},
    'shoes': {'name': 'کفش', 'description': 'کفش کودک'},
    'accessories': {'name': 'اکسسوری', 'description': 'اکسسوری و تزئینات'},
}

print('Updating categories...')
updated_count = 0

for slug, data in categories_mapping.items():
    try:
        category = Category.objects.get(slug=slug)
        category.name = data['name']
        category.description = data['description']
        category.save()
        updated_count += 1
        print(f'✅ Updated: {category.name} ({category.slug})')
    except Category.DoesNotExist:
        print(f'⚠️  Category with slug "{slug}" not found')

print(f'\n✅ Total categories updated: {updated_count}')
print(f'📊 Database has {Category.objects.count()} categories')

# Show all categories
print('\n📋 All categories:')
for cat in Category.objects.all():
    print(f'  - {cat.name} ({cat.slug})')
