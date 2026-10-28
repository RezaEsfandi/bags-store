"""
URL Configuration for ecommerce project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework_simplejwt.views import TokenRefreshView
from django.http import JsonResponse
from django.db import connection
from django.core.cache import cache
from django.views.generic import RedirectView


def healthz(request):
    """Liveness endpoint: process is running."""
    return JsonResponse({'status': 'ok'})


def readyz(request):
    """Readiness endpoint: application can reach its database."""
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
    except Exception:
        return JsonResponse({'status': 'unavailable', 'database': 'error'}, status=503)

    payload = {'status': 'ok', 'database': 'ok'}
    if getattr(settings, 'CACHE_URL', ''):
        try:
            cache.get('store-readiness-probe')
            payload['cache'] = 'ok'
        except Exception:
            payload.update(status='unavailable', cache='error')
            return JsonResponse(payload, status=503)
    return JsonResponse(payload)

def api_root(request):
    """Root API endpoint with welcome message"""
    return JsonResponse({
        'message': 'Welcome to Kids Fashion E-commerce API',
        'version': 'v1',
        'endpoints': {
            'api': '/api/v1/',
            'admin': '/admin/',
            'auth': '/api/v1/auth/',
            'products': '/api/v1/products/',
            'categories': '/api/v1/categories/',
            'orders': '/api/v1/orders/',
            'reviews': '/api/v1/reviews/',
        }
    })

urlpatterns = [
    path('healthz', healthz, name='healthz'),
    path('readyz', readyz, name='readyz'),

    # Root - redirect to API
    path('', api_root, name='api-root'),
    
    # Admin
    path('admin/', admin.site.urls),
    
    # API v1
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/', include('products.urls')),
    path('api/v1/', include('orders.urls')),
    path('api/v1/', include('payments.urls')),
    path('api/v1/', include('reviews.urls')),
    
    # JWT Token Refresh
    path('api/v1/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Custom admin site settings
admin.site.site_header = "Kids Fashion Admin"
admin.site.site_title = "Kids Fashion Admin Portal"
admin.site.index_title = "Welcome to Kids Fashion Administration"
