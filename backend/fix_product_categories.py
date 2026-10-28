# -*- coding: utf-8 -*-
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from products.models import Product, Category

# Get main categories
boys_cat = Category.objects.get(slug='boys-clothing')
girls_cat = Category.objects.get(slug='girls-clothing')
shoes_cat = Category.objects.get(slug='shoes')
accessories_cat = Category.objects.get(slug='accessories')

# Mapping sub-categories to main categories
mapping = {
    'boys-tshirt': boys_cat,
    'boys-pants': boys_cat,
    'boys-shoes': shoes_cat,
    'girls-dress': girls_cat,
    'girls-skirt': girls_cat,
    'girls-coat': girls_cat,
    'boys': boys_cat,
    'girls': girls_cat,
}

print('Updating product categories...')
updated = 0

for product in Product.objects.all():
    old_slug = product.category.slug
    if old_slug in mapping:
        old_name = product.category.name
        product.category = mapping[old_slug]
        product.save()
        updated += 1
        print(f'✅ {product.name}: {old_name} → {product.category.name}')

print(f'\n✅ Updated {updated} products')
print(f'\n📊 Products per category:')
for cat in [boys_cat, girls_cat, shoes_cat, accessories_cat]:
    count = Product.objects.filter(category=cat).count()
    print(f'  {cat.name}: {count} products')
