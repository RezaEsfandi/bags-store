# Django REST API Integration - Complete Setup

> **Historical architecture note**  
> This document describes an earlier admin integration snapshot. The current API base URL comes from `VITE_API_URL`; current auth/API behavior is defined by `src/utils/api.ts`, `src/utils/auth.ts`, backend endpoints, and tests.
>

## 🎯 Overview
Your admin dashboard has been successfully enhanced to integrate with your Django REST API backend. This implementation provides real data management capabilities, proper authentication, and comprehensive error handling.

## 🚀 What's Been Implemented

### 1. **Enhanced API Client** (`src/utils/api.ts`)
- **Base URL**: `http://127.0.0.1:8000/api/v1`
- **Authentication**: JWT Bearer token with automatic header injection
- **CORS Support**: `withCredentials: true` for cookie handling
- **Token Refresh**: Automatic token refresh on 401 errors
- **Timeout**: 15 seconds default, configurable per request

### 2. **Django Data Provider** (`src/utils/dataProvider.ts`)
- **CRUD Operations**: Full Create, Read, Update, Delete support
- **Pagination**: Django-style pagination with `page` and `page_size`
- **Filtering**: Advanced filtering with Django query parameters
- **Sorting**: Support for Django `ordering` parameter
- **Resource-Specific Methods**:
  - Products with inventory management
  - Orders with status updates
  - Payments with ZarinPal integration

### 3. **Authentication Provider** (`src/utils/authProvider.ts`)
- **JWT Authentication**: Login with email/password
- **Token Storage**: Access and refresh tokens in localStorage
- **Auto-Refresh**: Automatic token refresh on expiration
- **Permission System**: Role-based access control
- **Error Handling**: Proper logout on auth failures

### 4. **Configuration System** (`src/config/`)
- **Centralized Settings**: All API endpoints and configurations
- **Environment Support**: Development, staging, production configs
- **Resource Mapping**: Django model to frontend resource mapping
- **Feature Flags**: Enable/disable features as needed

## 🔗 API Endpoints Integration

### Orders Resource
```
Endpoint: /api/v1/orders/
Features:
- ✅ List orders with pagination
- ✅ Get order details
- ✅ Update order status
- ✅ Recent orders for dashboard
- ✅ Order analytics
```

### Products Resource
```
Endpoint: /api/v1/products/
Features:
- ✅ List products with filters
- ✅ Get product details with variants
- ✅ Update inventory (Size, Color, Stock)
- ✅ Low stock alerts
- ✅ Product management
```

### Authentication
```
Endpoints:
- POST /api/v1/auth/admin/login/
- POST /api/v1/auth/refresh/
- GET /api/v1/auth/verify/
- GET /api/v1/auth/user/
```

### ZarinPal Integration
```
Endpoints:
- POST /api/v1/payments/zarinpal/verify/
- GET /api/v1/payments/
```

## 🎨 Enhanced Dashboard Features

### Real-Time Data
- **Total Sales**: Calculated from actual orders
- **Order Count**: Real order statistics
- **Product Count**: Live product inventory
- **Recent Orders**: Last 5 orders with customer info
- **Low Stock Alerts**: Products with stock < 10

### Error Handling
- **Fallback Data**: Graceful degradation when API fails
- **Loading States**: User-friendly loading indicators  
- **Token Refresh**: Automatic authentication renewal
- **CORS Handling**: Proper cross-origin request support

## 🔧 Server Configuration

### Django Backend
```bash
URL: http://127.0.0.1:8000
Status: ✅ Running
CORS: ✅ Configured for localhost:3005
Authentication: ✅ JWT with refresh tokens
```

### React Admin Dashboard  
```bash
URL: http://localhost:3005
Status: ✅ Running
Build: ✅ TypeScript + Vite
Authentication: ✅ Connected to Django
```

## 🔐 Authentication Flow

1. **Login**: User enters email/password
2. **Token Storage**: Access + refresh tokens saved
3. **API Requests**: Bearer token automatically added
4. **Token Expiry**: Automatic refresh attempt
5. **Failure Handling**: Redirect to login on auth failure

## 📊 Data Flow

```
React Admin Dashboard (Port 3005)
         ↓ HTTP Requests
Django REST API (Port 8000)
         ↓ Database Queries  
SQLite Database (53 Orders, 17 Products)
         ↓ Real Data Response
Admin Dashboard (Live Updates)
```

## 🎯 Current Status

### ✅ Working Features
- Real data integration with Django API
- JWT authentication with token refresh
- Dashboard with live statistics
- Order management with status updates
- Product inventory management
- CORS properly configured
- Error handling with fallbacks
- Persian/Farsi number formatting

### 🚀 Ready for Production
- Environment-specific configurations
- Production API URL support
- Enhanced error logging
- Performance optimizations

## 📝 Usage Instructions

### 1. **Access the Dashboard**
```
URL: http://localhost:3005/login
Email: admin@example.com
Password: admin123
```

### 2. **View Real Data**
- Dashboard shows actual order and product statistics
- Recent orders from your database
- Low stock alerts for products < 10 units

### 3. **Manage Resources**
- Orders: View, update status, track payments
- Products: Manage inventory, sizes, colors
- Real-time updates from ZarinPal payments

## 🔄 ZarinPal Integration

When customers complete payments through ZarinPal:
1. Payment verification occurs in Django
2. Order status automatically updates
3. Admin dashboard reflects changes immediately
4. Real-time statistics update

## 📈 Next Steps for Enhancement

1. **WebSocket Integration**: Real-time notifications
2. **Advanced Analytics**: Revenue charts and reports  
3. **Bulk Operations**: Mass order/product management
4. **Export Features**: CSV/Excel data export
5. **File Upload**: Product image management

---

**🎉 Your admin dashboard is now fully connected to your Django REST API with real data integration!**