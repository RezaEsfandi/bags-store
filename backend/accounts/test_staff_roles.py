from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient


class StaffRolesTests(TestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_superuser('09120000001', 'Strong!owner42')
        self.staff = get_user_model().objects.create_user('09120000002', is_staff=True)
        self.client = APIClient()

    def test_unassigned_staff_cannot_access_admin(self):
        self.client.force_authenticate(self.staff)
        for path in ['auth/admin/customers/', 'auth/admin/settings/', 'auth/admin/logs/', 'auth/admin/storefront/', 'admin/products/', 'admin/orders/', 'admin/reviews/']:
            with self.subTest(path=path):
                self.assertEqual(self.client.get('/api/v1/' + path).status_code, 403)

    def test_role_matrix(self):
        paths = {'orders': 'auth/admin/customers/', 'inventory': 'admin/products/', 'content': 'auth/admin/contact-messages/'}
        for role in paths:
            self.staff.groups.set([Group.objects.get_or_create(name=role)[0]])
            self.client.force_authenticate(self.staff)
            for required, path in paths.items():
                with self.subTest(role=role, path=path):
                    self.assertEqual(self.client.get('/api/v1/' + path).status_code, 200 if role == required else 403)
            self.assertEqual(self.client.get('/api/v1/auth/admin/staff/').status_code, 403)

    def test_owner_creates_staff_with_validated_password_and_roles(self):
        self.client.force_authenticate(self.owner)
        payload = {'mobile': '09120000003', 'email': 'staff@example.com', 'password': 'Strong!staff42', 'roles': ['inventory']}
        response = self.client.post('/api/v1/auth/admin/staff/', payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn('password', response.data)
        user = get_user_model().objects.get(mobile=payload['mobile'])
        self.assertTrue(user.check_password(payload['password']))
        self.assertFalse(user.is_superuser)
        self.assertEqual(list(user.groups.values_list('name', flat=True)), ['inventory'])
        for changes in [{'roles': ['owner']}, {'password': '123'}, {'is_superuser': True}]:
            bad = {**payload, 'mobile': '09120000004', **changes}
            self.assertEqual(self.client.post('/api/v1/auth/admin/staff/', bad, format='json').status_code, 400)

    def test_owner_cannot_modify_superuser_and_staff_cannot_escalate(self):
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.patch(f'/api/v1/auth/admin/staff/{self.owner.pk}/', {'is_active': False}, format='json').status_code, 400)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.post('/api/v1/auth/admin/staff/', {}, format='json').status_code, 403)

    def test_dashboard_and_sales_chart_are_owner_only(self):
        self.staff.groups.add(Group.objects.get_or_create(name='orders')[0])
        self.client.force_authenticate(self.staff)
        for action in ['dashboard', 'sales_chart']:
            self.assertEqual(self.client.get(f'/api/v1/admin/orders/{action}/').status_code, 403)

    def test_staff_creation_rejects_non_object_payload(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post('/api/v1/auth/admin/staff/', [{'is_superuser': True}], format='json')
        self.assertEqual(response.status_code, 400)
