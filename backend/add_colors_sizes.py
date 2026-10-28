#!/usr/bin/env python
"""
Script to add colors and sizes to the database
"""

import os
import sys
import django

# Setup Django environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

django.setup()

from products.models import Color, Size

def create_colors():
    """Create default colors"""
    colors_data = [
        {'name': 'قرمز', 'hex_code': '#FF0000'},
        {'name': 'آبی', 'hex_code': '#0000FF'},
        {'name': 'سبز', 'hex_code': '#00FF00'},
        {'name': 'زرد', 'hex_code': '#FFFF00'},
        {'name': 'صورتی', 'hex_code': '#FFC0CB'},
        {'name': 'بنفش', 'hex_code': '#800080'},
        {'name': 'نارنجی', 'hex_code': '#FFA500'},
        {'name': 'سفید', 'hex_code': '#FFFFFF'},
        {'name': 'سیاه', 'hex_code': '#000000'},
        {'name': 'طوسی', 'hex_code': '#808080'},
    ]
    
    for color_data in colors_data:
        color, created = Color.objects.get_or_create(
            name=color_data['name'],
            defaults={'hex_code': color_data['hex_code']}
        )
        if created:
            print(f"Created color: {color.name}")
        else:
            print(f"Color already exists: {color.name}")

def create_sizes():
    """Create default sizes"""
    sizes_data = [
        {'name': '3-6 ماه'},
        {'name': '6-9 ماه'},
        {'name': '9-12 ماه'},
        {'name': '12-18 ماه'},
        {'name': '18-24 ماه'},
        {'name': '2-3 سال'},
        {'name': '3-4 سال'},
        {'name': '4-5 سال'},
        {'name': '5-6 سال'},
        {'name': '6-7 سال'},
        {'name': '7-8 سال'},
        {'name': '8-9 سال'},
        {'name': '9-10 سال'},
        {'name': '10-11 سال'},
        {'name': '11-12 سال'},
    ]
    
    for size_data in sizes_data:
        size, created = Size.objects.get_or_create(
            name=size_data['name']
        )
        if created:
            print(f"Created size: {size.name}")
        else:
            print(f"Size already exists: {size.name}")

if __name__ == '__main__':
    print("Creating colors and sizes...")
    create_colors()
    create_sizes()
    print("Done!")