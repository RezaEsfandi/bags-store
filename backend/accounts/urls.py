from .staff_views import StaffListCreateView, StaffDetailView, AdminMeView
from django.urls import path
from . import views
from .storefront_views import StorefrontContentView, AdminStorefrontContentView, AdminStorefrontAssetView

app_name = 'accounts'

urlpatterns = [
    path('admin/staff/', StaffListCreateView.as_view()),
    path('admin/staff/<int:pk>/', StaffDetailView.as_view()),
    path('admin/me/', AdminMeView.as_view()),
    path('storefront/', StorefrontContentView.as_view(), name='storefront'),
    path('admin/storefront/', AdminStorefrontContentView.as_view(), name='admin-storefront'),
    path('admin/storefront/assets/', AdminStorefrontAssetView.as_view(), name='admin-storefront-assets'),
    path('store-config/', views.StoreConfigView.as_view(), name='store-config'),
    # Admin Authentication
    path('admin/login/', views.AdminLoginView.as_view(), name='admin-login'),
    
    # Authentication
    path('send-otp/', views.SendOTPView.as_view(), name='send-otp'),
    path('verify-otp/', views.VerifyOTPView.as_view(), name='verify-otp'),
    path('logout/', views.logout_view, name='logout'),
    
    # Public site forms
    path('newsletter/', views.NewsletterSubscribeView.as_view(), name='newsletter-subscribe'),
    path('contact/', views.ContactMessageCreateView.as_view(), name='contact-create'),

    # Admin customer/site management
    path('admin/customers/', views.AdminCustomerListView.as_view(), name='admin-customers'),
    path('admin/customers/<int:pk>/', views.AdminCustomerDetailView.as_view(), name='admin-customer-detail'),
    path('admin/contact-messages/', views.AdminContactMessageListView.as_view(), name='admin-contact-messages'),
    path('admin/subscribers/', views.AdminSubscriberListView.as_view(), name='admin-subscribers'),
    path('admin/subscribers/<int:pk>/', views.AdminSubscriberDetailView.as_view(), name='admin-subscriber-detail'),
    path('admin/contact-messages/<int:pk>/', views.AdminContactMessageDetailView.as_view(), name='admin-contact-message-detail'),
    path('admin/settings/', views.AdminSiteSettingListCreateView.as_view(), name='admin-settings'),
    path('admin/settings/<int:pk>/', views.AdminSiteSettingDetailView.as_view(), name='admin-setting-detail'),
    path('admin/logs/', views.AdminLogTailView.as_view(), name='admin-log-tail'),

    # Profile
    path('profile/', views.UserProfileView.as_view(), name='profile'),
    
    # Addresses
    path('addresses/', views.AddressListCreateView.as_view(), name='address-list'),
    path('addresses/<int:pk>/', views.AddressDetailView.as_view(), name='address-detail'),
]
