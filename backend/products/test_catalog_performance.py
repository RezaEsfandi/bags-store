from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from .models import Category, Product


class CatalogQueryBudgetTests(TestCase):
    def test_primary_image_selection_does_not_add_a_query_for_every_card(self):
        category = Category.objects.create(name='Bags', slug='query-budget')
        Product.objects.create(name='Bag', slug='query-bag', category=category, base_price=100)
        client = APIClient()
        with CaptureQueriesContext(connection) as first:
            response = client.get('/api/v1/products/?page_size=100')
        self.assertEqual(response.status_code, 200)
        for number in range(9):
            Product.objects.create(name='Bag', slug=f'query-bag-{number}', category=category, base_price=100)
        with CaptureQueriesContext(connection) as many:
            response = client.get('/api/v1/products/?page_size=100')
        self.assertEqual(response.data['count'], 10)
        self.assertLessEqual(len(many), len(first) + 2,
                             f'Catalog queries grew from {len(first)} to {len(many)} for 9 extra cards')
