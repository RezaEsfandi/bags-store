"""Explicit admin capabilities. is_staff alone grants no API access."""
from rest_framework.permissions import BasePermission

ROLES = ('orders', 'inventory', 'content')


def staff_roles(user):
    if not user or not user.is_authenticated or not user.is_active or not user.is_staff:
        return []
    return list(ROLES) if user.is_superuser else list(user.groups.filter(name__in=ROLES).values_list('name', flat=True))


def admin_identity(user):
    return {'id': user.pk, 'name': user.full_name or user.mobile, 'email': user.email,
            'role': 'admin' if user.is_superuser else 'staff', 'roles': staff_roles(user),
            'is_superuser': user.is_superuser}


class RolePermission(BasePermission):
    role = None

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.is_staff and
                    (user.is_superuser or self.role in staff_roles(user)))


class OrdersPermission(RolePermission):
    role = 'orders'


class InventoryPermission(RolePermission):
    role = 'inventory'


class ContentPermission(RolePermission):
    role = 'content'


class OwnerPermission(RolePermission):
    pass
