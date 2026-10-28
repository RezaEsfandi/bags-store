# Step-by-Step MVP Implementation Guide

## 🎯 Development Roadmap (8-10 Weeks)

---

## **PHASE 1: Project Setup & Infrastructure (Week 1)**

### Backend Setup

#### 1.1 Initialize Django Project
```bash
# Create project directory
mkdir ecommerce-backend && cd ecommerce-backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install django djangorestframework djangorestframework-simplejwt
pip install psycopg2-binary pillow python-decouple
pip install django-cors-headers django-filter
pip install celery redis  # For background tasks
pip install boto3  # For S3
pip install sentry-sdk  # For monitoring
pip install requests  # For API calls (SMS, ZarinPal)

# Save dependencies
pip freeze > requirements.txt

# Create Django project
django-admin startproject config .

# Create apps
python manage.py startapp accounts
python manage.py startapp products
python manage.py startapp orders
python manage.py startapp payments
python manage.py startapp reviews
```

#### 1.2 Configure settings.py
```python
# config/settings.py
import os
from decouple import config

# Security
SECRET_KEY = config('SECRET_KEY')
DEBUG = config('DEBUG', default=False, cast=bool)
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1').split(',')

# Database
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('DB_NAME'),
        'USER': config('DB_USER'),
        'PASSWORD': config('DB_PASSWORD'),
        'HOST': config('DB_HOST', default='localhost'),
        'PORT': config('DB_PORT', default='5432'),
    }
}

# Installed Apps
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third party
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'django_filters',
    
    # Local apps
    'accounts',
    'products',
    'orders',
    'payments',
    'reviews',
]

# Middleware
MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# CORS Settings
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Custom User Model
AUTH_USER_MODEL = 'accounts.User'

# REST Framework
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ),
}

# JWT Settings
from datetime import timedelta

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(days=1),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=30),
    'ROTATE_REFRESH_TOKENS': True,
}

# S3 Configuration (for media files)
AWS_ACCESS_KEY_ID = config('AWS_ACCESS_KEY_ID')
AWS_SECRET_ACCESS_KEY = config('AWS_SECRET_ACCESS_KEY')
AWS_STORAGE_BUCKET_NAME = config('AWS_STORAGE_BUCKET_NAME')
AWS_S3_REGION_NAME = config('AWS_S3_REGION_NAME', default='us-east-1')

# Sentry (Error Monitoring)
import sentry_sdk
sentry_sdk.init(
    dsn=config('SENTRY_DSN', default=''),
    traces_sample_rate=1.0,
)
```

#### 1.3 Create .env file
```bash
# .env
SECRET_KEY=your-secret-key-here
DEBUG=True

# Database
DB_NAME=ecommerce_db
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432

# S3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_STORAGE_BUCKET_NAME=your-bucket-name

# SMS Gateway
SMS_API_KEY=your-sms-api-key
SMS_API_URL=https://api.sms-provider.com/send

# ZarinPal
ZARINPAL_MERCHANT_ID=your-merchant-id
ZARINPAL_SANDBOX=True

# Sentry
SENTRY_DSN=your-sentry-dsn
```

#### 1.4 Setup PostgreSQL Database
```bash
# Install PostgreSQL (if not installed)
# On Ubuntu:
sudo apt-get install postgresql postgresql-contrib

# Create database
sudo -u postgres psql
CREATE DATABASE ecommerce_db;
CREATE USER ecommerce_user WITH PASSWORD 'yourpassword';
ALTER ROLE ecommerce_user SET client_encoding TO 'utf8';
ALTER ROLE ecommerce_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE ecommerce_user SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE ecommerce_db TO ecommerce_user;
\q
```

### Frontend Setup

#### 1.5 Initialize Next.js Project
```bash
# Create Next.js app with TypeScript
npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir

cd frontend

# Install dependencies
npm install axios
npm install zustand
npm install @tanstack/react-query
npm install framer-motion
npm install react-hook-form
npm install zod  # For validation
npm install sonner  # For toast notifications
npm install lucide-react  # For icons
npm install embla-carousel-react  # For image carousel
npm install @radix-ui/react-dialog  # For modals
npm install @radix-ui/react-dropdown-menu
npm install @radix-ui/react-select
npm install date-fns  # For date formatting

# Dev dependencies
npm install -D @types/node
```

#### 1.6 Configure Next.js (next.config.js)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      's3.amazonaws.com',
      'your-bucket-name.s3.amazonaws.com',
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
}

module.exports = nextConfig
```

#### 1.7 Create .env.local
```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## **PHASE 2: Core Backend Development (Week 2-3)**

### 2.1 Implement User Authentication Models
```bash
# Copy the models.py content to accounts/models.py
python manage.py makemigrations
python manage.py migrate
```

### 2.2 Create Authentication Serializers
```python
# accounts/serializers.py
from rest_framework import serializers
from .models import User, OTPVerification
from django.utils import timezone
from datetime import timedelta

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'mobile', 'first_name', 'last_name', 'email', 'is_verified', 'date_joined']
        read_only_fields = ['id', 'is_verified', 'date_joined']

class SendOTPSerializer(serializers.Serializer):
    mobile = serializers.CharField(max_length=11)
    purpose = serializers.ChoiceField(choices=['login', 'register', 'password_reset'])
    
    def validate_mobile(self, value):
        if not value.startswith('09') or len(value) != 11:
            raise serializers.ValidationError("Invalid mobile number format")
        return value

class VerifyOTPSerializer(serializers.Serializer):
    mobile = serializers.CharField(max_length=11)
    otp_code = serializers.CharField(max_length=6)
    purpose = serializers.CharField()
```

### 2.3 Implement Authentication Views
```python
# accounts/views.py
from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils import timezone
from datetime import timedelta
import random

from .models import User, OTPVerification
from .serializers import UserSerializer, SendOTPSerializer, VerifyOTPSerializer
from .utils import send_sms

@api_view(['POST'])
@permission_classes([AllowAny])
def send_otp(request):
    """Send OTP to user's mobile number"""
    serializer = SendOTPSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    
    mobile = serializer.validated_data['mobile']
    purpose = serializer.validated_data['purpose']
    
    # Generate 6-digit OTP
    otp_code = str(random.randint(100000, 999999))
    
    # Create OTP record
    expires_at = timezone.now() + timedelta(minutes=2)
    OTPVerification.objects.create(
        mobile=mobile,
        otp_code=otp_code,
        purpose=purpose,
        expires_at=expires_at
    )
    
    # Send SMS
    message = f"Your verification code is: {otp_code}"
    send_sms(mobile, message)
    
    return Response({
        'success': True,
        'message': 'OTP sent successfully',
        'expires_in': 120
    }, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    """Verify OTP and login/register user"""
    serializer = VerifyOTPSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    
    mobile = serializer.validated_data['mobile']
    otp_code = serializer.validated_data['otp_code']
    purpose = serializer.validated_data['purpose']
    
    # Find valid OTP
    try:
        otp = OTPVerification.objects.get(
            mobile=mobile,
            otp_code=otp_code,
            purpose=purpose,
            is_verified=False
        )
    except OTPVerification.DoesNotExist:
        return Response({
            'error': 'Invalid OTP code'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check expiration
    if otp.is_expired():
        return Response({
            'error': 'OTP has expired'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Mark as verified
    otp.is_verified = True
    otp.verified_at = timezone.now()
    otp.save()
    
    # Get or create user
    user, created = User.objects.get_or_create(mobile=mobile)
    if created:
        user.is_verified = True
        user.save()
    
    # Generate JWT tokens
    refresh = RefreshToken.for_user(user)
    
    return Response({
        'success': True,
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': UserSerializer(user).data
    }, status=status.HTTP_200_OK)
```

### 2.4 Implement SMS Utility
```python
# accounts/utils.py
import requests
from decouple import config

def send_sms(mobile, message):
    """Send SMS via SMS gateway API"""
    api_url = config('SMS_API_URL')
    api_key = config('SMS_API_KEY')
    
    # Example for a generic SMS gateway
    payload = {
        'api_key': api_key,
        'receptor': mobile,
        'message': message
    }
    
    try:
        response = requests.post(api_url, json=payload)
        return response.status_code == 200
    except Exception as e:
        print(f"SMS sending failed: {str(e)}")
        return False
```

### 2.5 Configure URLs
```python
# accounts/urls.py
from django.urls import path
from . import views

urlpatterns = [
    path('send-otp/', views.send_otp, name='send-otp'),
    path('verify-otp/', views.verify_otp, name='verify-otp'),
]

# config/urls.py
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('accounts.urls')),
]
```

### 2.6 Implement Product Models
```bash
# Copy product-related models from models.py to products/models.py
python manage.py makemigrations
python manage.py migrate
```

### 2.7 Create Product Serializers
```python
# products/serializers.py
from rest_framework import serializers
from .models import Product, ProductVariant, Category, Brand, Color, SizeChart

class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ['id', 'name', 'hex_code']

class SizeChartSerializer(serializers.ModelSerializer):
    class Meta:
        model = SizeChart
        fields = ['id', 'name', 'age_min_months', 'age_max_months']

class ProductVariantSerializer(serializers.ModelSerializer):
    color = ColorSerializer(read_only=True)
    size = SizeChartSerializer(read_only=True)
    price = serializers.SerializerMethodField()
    
    class Meta:
        model = ProductVariant
        fields = ['id', 'size', 'color', 'sku', 'price', 'stock_quantity', 
                  'is_in_stock', 'is_low_stock']
    
    def get_price(self, obj):
        return obj.get_price()

class ProductListSerializer(serializers.ModelSerializer):
    primary_image = serializers.SerializerMethodField()
    category = serializers.StringRelatedField()
    brand = serializers.StringRelatedField()
    
    class Meta:
        model = Product
        fields = ['id', 'name', 'slug', 'short_description', 'base_price',
                  'primary_image', 'category', 'brand', 'is_featured']
    
    def get_primary_image(self, obj):
        primary = obj.images.filter(is_primary=True).first()
        return primary.image_url if primary else None

class ProductDetailSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)
    category = serializers.StringRelatedField()
    brand = serializers.StringRelatedField()
    
    class Meta:
        model = Product
        fields = '__all__'
    
    def get_images(self, obj):
        return [{'id': img.id, 'image_url': img.image_url, 'is_primary': img.is_primary}
                for img in obj.images.all()]
```

---

## **PHASE 3: Frontend Core Development (Week 4-5)**

### 3.1 Setup API Client
```typescript
// lib/api/client.ts
import axios from 'axios'

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add JWT token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Try to refresh token
      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/refresh/`, {
            refresh: refreshToken,
          })
          localStorage.setItem('access_token', data.access)
          error.config.headers.Authorization = `Bearer ${data.access}`
          return axios(error.config)
        } catch {
          // Refresh failed, logout user
          localStorage.clear()
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default apiClient
```

### 3.2 Implement Authentication Hook
```typescript
// lib/hooks/useAuth.ts
'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import apiClient from '@/lib/api/client'

interface User {
  id: string
  mobile: string
  first_name: string
  last_name: string
  email?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  login: (mobile: string, otpCode: string) => Promise<void>
  logout: () => void
  updateUser: (user: Partial<User>) => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      
      login: async (mobile, otpCode) => {
        const { data } = await apiClient.post('/auth/verify-otp/', {
          mobile,
          otp_code: otpCode,
          purpose: 'login',
        })
        
        localStorage.setItem('access_token', data.access)
        localStorage.setItem('refresh_token', data.refresh)
        
        set({
          user: data.user,
          accessToken: data.access,
          refreshToken: data.refresh,
          isAuthenticated: true,
        })
      },
      
      logout: () => {
        localStorage.clear()
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        })
      },
      
      updateUser: (userData) => set((state) => ({
        user: state.user ? { ...state.user, ...userData } : null,
      })),
    }),
    {
      name: 'auth-storage',
    }
  )
)
```

---

## **PHASE 4: E-commerce Features (Week 6-7)**

### 4.1 Implement Cart Functionality
### 4.2 Build Product Listing & Filtering
### 4.3 Create Product Detail Page
### 4.4 Implement Checkout Flow
### 4.5 Integrate ZarinPal Payment

---

## **PHASE 5: Advanced Features (Week 8)**

### 5.1 Review & Rating System
### 5.2 Similar Products Algorithm
### 5.3 Live Search Implementation
### 5.4 User Dashboard
### 5.5 Admin Panel

---

## **PHASE 6: Testing & Optimization (Week 9)**

### 6.1 Unit Tests (Backend)
### 6.2 Integration Tests
### 6.3 Frontend Testing
### 6.4 Performance Optimization
### 6.5 SEO Optimization

---

## **PHASE 7: Deployment (Week 10)**

### 7.1 Backend Deployment (Railway/DigitalOcean)
### 7.2 Frontend Deployment (Vercel)
### 7.3 Database Setup (Managed PostgreSQL)
### 7.4 S3 Configuration
### 7.5 Domain & SSL Setup
### 7.6 Monitoring & Logging

---

## 🚀 Quick Start Commands

### Backend
```bash
# Run migrations
python manage.py makemigrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

### Frontend
```bash
# Development
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

---

## 📊 Progress Tracking Checklist

- [ ] Phase 1: Project Setup Complete
- [ ] Phase 2: Backend Core Complete
- [ ] Phase 3: Frontend Core Complete
- [ ] Phase 4: E-commerce Features Complete
- [ ] Phase 5: Advanced Features Complete
- [ ] Phase 6: Testing Complete
- [ ] Phase 7: Deployment Complete

---

This roadmap provides a clear path from setup to deployment!
