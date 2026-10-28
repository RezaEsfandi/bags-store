# API Architecture & Endpoints Documentation

## Current LILA contract (2026-10-29)

Local launcher API: `http://127.0.0.1:8200/api/v1/`. Examples below this section include older foundation routes; executable serializers, routes and tests take precedence.

JWT requests use `Authorization: Bearer <access>`. OTP: `POST auth/send-otp/`, `POST auth/verify-otp/`. Console codes are development-only. `GET auth/store-config/` exposes safe provider readiness, never keys.

### Shopping and payment

- `GET products/`, `GET products/{slug}/`, `GET categories/`: public catalog with active public variants.
- `POST cart/merge/`: `{items:[{variant_id,quantity}]}`; authenticated MAX-quantity guest migration.
- `POST orders/create_order/`: server prices/shipping/coupon validation. Optional `Idempotency-Key` (bounded ASCII, up to 128 characters) returns the same owned order on retry.
- `POST payments/initiate/`, `POST payments/verify/`: server-owned state. Provider timeouts retain pending state. Catalog prices are toman; gateway amounts are rial.
- Demo endpoints require DEBUG and demo provider; production without real keys fails closed.

### Full-order returns

| Endpoint | Access | Body / result |
| --- | --- | --- |
| `GET orders/{id}/return-request/` | Order owner | Public record, or null |
| `POST orders/{id}/return-request/` | Order owner | `{reason}`; one request per fully paid order, retry returns existing |
| `GET admin/returns/?order={id}` | Orders staff / owner | Paginated requests |
| `GET admin/returns/{id}/` | Orders staff / owner | Audited details |
| `POST admin/returns/{id}/review/` | Orders staff / owner | `{decision:"approved"|"rejected",note}` |
| `POST admin/returns/{id}/receive/` | Orders staff / owner | `{confirmed:true,restock:false}`; receipt only by default. Explicit `restock:true` restores sellable stock once |
| `POST admin/returns/{id}/record-refund/` | Orders staff / owner | `{amount,reference,note}`; full order total only |

Workflow: requested → approved → received → refunded, or requested → rejected. Fulfillment is blocked after approval. Successful payment is rechecked under consistent locks. Damaged goods can be received and refunded without increasing sellable inventory. Duplicate receipt/refund calls have no repeated effect; conflicting restock decisions or refund evidence are rejected. Recording a refund documents an externally completed transfer; it never sends money. Customer responses exclude staff/payment IDs and internal refund notes. Partial returns and automatic bank refunds are outside this version.

### Staff administration

- `POST auth/admin/login/`: tokens and identity with `roles` and `is_superuser`.
- `GET auth/admin/me/`: current staff identity.
- `GET/POST auth/admin/staff/`, `GET/PATCH auth/admin/staff/{id}/`: owner only. Fields: mobile, full_name, email, is_active, roles, write-only password. New staff need a validated initial password. Superusers cannot be edited here; privilege flags cannot be assigned.

| Role | Allowed administration |
| --- | --- |
| Owner (`is_superuser`) | All sections, staff, settings, logs, dashboard and reports |
| `orders` | Orders, returns, customers, coupons and shipping methods |
| `inventory` | Products, variants, categories, brands, colors/sizes and product media |
| `content` | Site content/assets, reviews, messages and newsletter subscribers |

Roles are Django groups and may be combined. `is_staff` alone grants no commerce administration access. Every server request enforces permissions; menu visibility is supplementary.

### Merchant audit

`python manage.py audit_launch --json` reports issue codes and product identifiers without changing data. `--strict` exits nonzero with blockers. It never prints provider keys, contact values, customer details or passwords. See [merchant worksheet](../docs/MERCHANT-CONTENT-WORKSHEET.md).

---

## Base URL
```
Development: http://localhost:8000/api/v1/
Production: https://yourdomain.com/api/v1/
```

## Authentication
- **Type**: JWT (JSON Web Token)
- **Headers**: `Authorization: Bearer <access_token>`
- **Token Refresh**: Automatic refresh using refresh token

---

## 📍 API ENDPOINTS OVERVIEW

### **1. AUTHENTICATION & USER MANAGEMENT**

#### Send OTP
```http
POST /auth/send-otp/
```
**Request Body:**
```json
{
  "mobile": "09123456789",
  "purpose": "login"  // or "register", "password_reset"
}
```
**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "expires_in": 120  // seconds
}
```

#### Verify OTP & Login/Register
```http
POST /auth/verify-otp/
```
**Request Body:**
```json
{
  "mobile": "09123456789",
  "otp_code": "123456",
  "purpose": "login"
}
```
**Response:**
```json
{
  "success": true,
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": "uuid",
    "mobile": "09123456789",
    "first_name": "John",
    "last_name": "Doe",
    "is_verified": true
  }
}
```

#### Refresh Token
```http
POST /auth/refresh/
```
**Request Body:**
```json
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

#### Get Current User Profile
```http
GET /auth/me/
```
**Response:**
```json
{
  "id": "uuid",
  "mobile": "09123456789",
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "is_verified": true,
  "date_joined": "2026-01-15T10:30:00Z"
}
```

#### Update User Profile
```http
PATCH /auth/me/
```
**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com"
}
```

---

### **2. ADDRESS MANAGEMENT**

#### List User Addresses
```http
GET /addresses/
```
**Response:**
```json
{
  "count": 2,
  "results": [
    {
      "id": 1,
      "title": "Home",
      "recipient_name": "John Doe",
      "recipient_mobile": "09123456789",
      "province": "Tehran",
      "city": "Tehran",
      "postal_code": "1234567890",
      "address_line": "Street 123, Building 45",
      "is_default": true
    }
  ]
}
```

#### Create Address
```http
POST /addresses/
```
**Request Body:**
```json
{
  "title": "Office",
  "recipient_name": "John Doe",
  "recipient_mobile": "09123456789",
  "province": "Tehran",
  "city": "Tehran",
  "postal_code": "1234567890",
  "address_line": "Street 456, Building 78",
  "is_default": false
}
```

#### Update Address
```http
PATCH /addresses/{id}/
```

#### Delete Address
```http
DELETE /addresses/{id}/
```

#### Set Default Address
```http
POST /addresses/{id}/set-default/
```

---

### **3. PRODUCT CATALOG**

#### List Products (with Filtering & Search)
```http
GET /products/?category=uuid&gender=boy&search=shirt&min_price=100000&max_price=500000&page=1&page_size=20
```
**Query Parameters:**
- `category` (UUID): Filter by category
- `brand` (UUID): Filter by brand
- `gender` (boy/girl/unisex): Filter by gender
- `size` (UUID): Filter by available size
- `color` (UUID): Filter by available color
- `min_price`, `max_price`: Price range
- `search`: Full-text search in name and description
- `is_featured` (bool): Featured products only
- `ordering`: Sort by `-created_at`, `base_price`, `-base_price`, `name`

**Response:**
```json
{
  "count": 150,
  "next": "http://localhost:8000/api/v1/products/?page=2",
  "previous": null,
  "results": [
    {
      "id": "uuid",
      "name": "Cotton T-Shirt for Boys",
      "slug": "cotton-tshirt-boys",
      "sku": "TS-BOY-001",
      "category": {
        "id": "uuid",
        "name": "T-Shirts",
        "slug": "t-shirts"
      },
      "brand": {
        "id": "uuid",
        "name": "KidStyle",
        "logo": "https://s3.../logo.png"
      },
      "short_description": "Comfortable cotton t-shirt",
      "base_price": "250000",
      "gender": "boy",
      "primary_image": "https://s3.../product.jpg",
      "is_featured": false,
      "average_rating": 4.5,
      "review_count": 23,
      "available_sizes": ["6-12 months", "12-18 months"],
      "available_colors": [
        {"id": "uuid", "name": "Blue", "hex_code": "#0000FF"}
      ],
      "is_in_stock": true
    }
  ]
}
```

#### Get Product Detail
```http
GET /products/{slug}/
```
**Response:**
```json
{
  "id": "uuid",
  "name": "Cotton T-Shirt for Boys",
  "slug": "cotton-tshirt-boys",
  "sku": "TS-BOY-001",
  "description": "High-quality cotton t-shirt...",
  "short_description": "Comfortable cotton t-shirt",
  "category": {...},
  "brand": {...},
  "base_price": "250000",
  "gender": "boy",
  "material": "100% Cotton",
  "care_instructions": "Machine wash cold...",
  "images": [
    {
      "id": 1,
      "image_url": "https://s3.../image1.jpg",
      "alt_text": "Front view",
      "is_primary": true
    }
  ],
  "variants": [
    {
      "id": "uuid",
      "size": {
        "id": "uuid",
        "name": "6-12 months",
        "age_min_months": 6,
        "age_max_months": 12
      },
      "color": {
        "id": "uuid",
        "name": "Blue",
        "hex_code": "#0000FF"
      },
      "sku": "TS-BOY-001-6M-BL",
      "price": "250000",
      "stock_quantity": 15,
      "is_in_stock": true,
      "is_low_stock": false
    }
  ],
  "average_rating": 4.5,
  "review_count": 23,
  "view_count": 1250,
  "meta_title": "Buy Cotton T-Shirt for Boys...",
  "meta_description": "Shop the best cotton t-shirts...",
  "similar_products": [
    {
      "id": "uuid",
      "name": "Similar Product",
      "slug": "similar-product",
      "base_price": "200000",
      "primary_image": "https://s3.../similar.jpg"
    }
  ]
}
```

#### Get Similar Products
```http
GET /products/{slug}/similar/
```
Returns products from same category with similar attributes.

#### Live Search
```http
GET /products/search/?q=shirt&limit=10
```
**Response:**
```json
{
  "results": [
    {
      "id": "uuid",
      "name": "Cotton T-Shirt",
      "slug": "cotton-tshirt",
      "base_price": "250000",
      "primary_image": "https://s3.../image.jpg"
    }
  ]
}
```

---

### **4. CATEGORIES & FILTERS**

#### List Categories (Hierarchical)
```http
GET /categories/
```
**Response:**
```json
{
  "results": [
    {
      "id": "uuid",
      "name": "Clothing",
      "slug": "clothing",
      "image": "https://s3.../category.jpg",
      "children": [
        {
          "id": "uuid",
          "name": "T-Shirts",
          "slug": "t-shirts",
          "product_count": 45
        }
      ]
    }
  ]
}
```

#### Get Category Detail with Products
```http
GET /categories/{slug}/
```

#### List Brands
```http
GET /brands/
```

#### List Sizes
```http
GET /sizes/
```

#### List Colors
```http
GET /colors/
```

---

### **5. SHOPPING CART**

#### Get Cart
```http
GET /cart/
```
**Response:**
```json
{
  "items": [
    {
      "id": "uuid",
      "variant": {
        "id": "uuid",
        "product": {
          "name": "Cotton T-Shirt",
          "slug": "cotton-tshirt",
          "primary_image": "https://s3.../image.jpg"
        },
        "size": {"name": "6-12 months"},
        "color": {"name": "Blue", "hex_code": "#0000FF"},
        "price": "250000"
      },
      "quantity": 2,
      "subtotal": "500000"
    }
  ],
  "subtotal": "500000",
  "item_count": 2
}
```

#### Add to Cart
```http
POST /cart/add/
```
**Request Body:**
```json
{
  "variant_id": "uuid",
  "quantity": 1
}
```

#### Update Cart Item
```http
PATCH /cart/items/{id}/
```
**Request Body:**
```json
{
  "quantity": 3
}
```

#### Remove from Cart
```http
DELETE /cart/items/{id}/
```

#### Clear Cart
```http
POST /cart/clear/
```

---

### **6. COUPONS**

#### Validate Coupon
```http
POST /coupons/validate/
```
**Request Body:**
```json
{
  "code": "SUMMER2026",
  "cart_total": "500000"
}
```
**Response:**
```json
{
  "valid": true,
  "code": "SUMMER2026",
  "discount_type": "percentage",
  "discount_value": "20",
  "discount_amount": "100000",
  "message": "20% discount applied successfully"
}
```

---

### **7. SHIPPING**

#### Get Available Shipping Methods
```http
GET /shipping/methods/?cart_total=500000&total_weight=1.5
```
**Response:**
```json
{
  "results": [
    {
      "id": 1,
      "name": "Standard Delivery",
      "description": "3-5 business days",
      "cost": "50000",
      "estimated_days_min": 3,
      "estimated_days_max": 5,
      "is_free": false
    },
    {
      "id": 2,
      "name": "Free Shipping",
      "description": "Orders above 1,000,000 Rials",
      "cost": "0",
      "estimated_days_min": 5,
      "estimated_days_max": 7,
      "is_free": true
    }
  ]
}
```

---

### **8. ORDERS & CHECKOUT**

#### Create Order (Initiate Checkout)
```http
POST /orders/
```
**Request Body:**
```json
{
  "shipping_address_id": 1,
  "shipping_method_id": 1,
  "coupon_code": "SUMMER2026",
  "customer_notes": "Please deliver in the morning"
}
```
**Response:**
```json
{
  "order": {
    "id": "uuid",
    "order_number": "ORD-2026-00123",
    "status": "pending_payment",
    "subtotal": "500000",
    "shipping_cost": "50000",
    "discount_amount": "100000",
    "total_amount": "450000",
    "created_at": "2026-02-12T10:30:00Z"
  },
  "payment_url": "https://zarinpal.com/pg/StartPay/..."
}
```

#### Get Order Detail
```http
GET /orders/{order_number}/
```
**Response:**
```json
{
  "id": "uuid",
  "order_number": "ORD-2026-00123",
  "status": "paid",
  "items": [
    {
      "product_name": "Cotton T-Shirt",
      "size_name": "6-12 months",
      "color_name": "Blue",
      "quantity": 2,
      "unit_price": "250000",
      "total_price": "500000"
    }
  ],
  "shipping_address": {...},
  "shipping_method": {...},
  "subtotal": "500000",
  "shipping_cost": "50000",
  "discount_amount": "100000",
  "total_amount": "450000",
  "tracking_number": "TR123456789",
  "created_at": "2026-02-12T10:30:00Z",
  "paid_at": "2026-02-12T10:35:00Z"
}
```

#### List User Orders
```http
GET /orders/?status=paid&page=1
```

#### Cancel Order
```http
POST /orders/{order_number}/cancel/
```

---

### **9. PAYMENT (ZarinPal Integration)**

#### Initiate Payment
```http
POST /payments/initiate/
```
**Request Body:**
```json
{
  "order_id": "uuid",
  "callback_url": "https://yourdomain.com/payment/callback"
}
```
**Response:**
```json
{
  "payment_url": "https://www.zarinpal.com/pg/StartPay/A1B2C3...",
  "authority": "A1B2C3D4E5F6..."
}
```

#### Verify Payment (Callback Handler)
```http
POST /payments/verify/
```
**Request Body:**
```json
{
  "authority": "A1B2C3D4E5F6...",
  "status": "OK"
}
```
**Response:**
```json
{
  "success": true,
  "ref_id": "123456789",
  "order_number": "ORD-2026-00123",
  "amount": "450000"
}
```

---

### **10. REVIEWS & RATINGS**

#### List Product Reviews
```http
GET /products/{slug}/reviews/?page=1&ordering=-created_at
```
**Response:**
```json
{
  "count": 23,
  "average_rating": 4.5,
  "rating_distribution": {
    "5": 15,
    "4": 5,
    "3": 2,
    "2": 1,
    "1": 0
  },
  "results": [
    {
      "id": "uuid",
      "user": {
        "first_name": "John",
        "last_name": "D."
      },
      "rating": 5,
      "title": "Great quality!",
      "comment": "My son loves this t-shirt...",
      "size_feedback": "true",
      "is_verified_purchase": true,
      "images": [
        {"image_url": "https://s3.../review1.jpg"}
      ],
      "helpful_count": 12,
      "created_at": "2026-02-10T14:20:00Z"
    }
  ]
}
```

#### Create Review
```http
POST /products/{slug}/reviews/
```
**Request Body (multipart/form-data):**
```json
{
  "rating": 5,
  "title": "Great quality!",
  "comment": "My son loves this t-shirt...",
  "size_feedback": "true",
  "images": [File, File]  // Max 5 images
}
```

#### Mark Review as Helpful
```http
POST /reviews/{id}/helpful/
```

---

### **11. WISHLIST**

#### Get User Wishlist
```http
GET /wishlist/
```

#### Add to Wishlist
```http
POST /wishlist/
```
**Request Body:**
```json
{
  "product_id": "uuid"
}
```

#### Remove from Wishlist
```http
DELETE /wishlist/{product_id}/
```

---

### **12. ADMIN DASHBOARD (Custom APIs)**

#### Dashboard Statistics
```http
GET /admin/dashboard/stats/
```
**Response:**
```json
{
  "today": {
    "orders": 45,
    "revenue": "25000000",
    "new_users": 12
  },
  "this_month": {
    "orders": 890,
    "revenue": "450000000",
    "new_users": 230
  },
  "top_products": [...],
  "low_stock_alerts": [...]
}
```

#### Manage Orders
```http
GET /admin/orders/?status=processing&page=1
PATCH /admin/orders/{id}/
```

#### Update Order Status
```http
POST /admin/orders/{id}/update-status/
```
**Request Body:**
```json
{
  "status": "shipped",
  "tracking_number": "TR123456789"
}
```

#### Manage Products
```http
POST /admin/products/
PATCH /admin/products/{id}/
DELETE /admin/products/{id}/
```

#### Manage Inventory
```http
PATCH /admin/variants/{id}/stock/
```
**Request Body:**
```json
{
  "stock_quantity": 50
}
```

---

## 🔒 AUTHENTICATION FLOW

```mermaid
sequenceDiagram
    User->>Frontend: Enter mobile number
    Frontend->>Backend: POST /auth/send-otp/
    Backend->>SMS Gateway: Send OTP
    SMS Gateway-->>User: SMS with OTP code
    User->>Frontend: Enter OTP
    Frontend->>Backend: POST /auth/verify-otp/
    Backend-->>Frontend: JWT tokens + user data
    Frontend->>Frontend: Store tokens in cookies/localStorage
    Frontend->>Backend: API calls with Bearer token
```

---

## 🛒 CHECKOUT FLOW

```mermaid
sequenceDiagram
    User->>Frontend: Click Checkout
    Frontend->>Backend: POST /orders/
    Backend->>Backend: Create order & reserve stock
    Backend->>ZarinPal: Request payment URL
    ZarinPal-->>Backend: Payment URL + Authority
    Backend-->>Frontend: Order + Payment URL
    Frontend->>User: Redirect to ZarinPal
    User->>ZarinPal: Complete payment
    ZarinPal->>Frontend: Redirect to callback
    Frontend->>Backend: POST /payments/verify/
    Backend->>ZarinPal: Verify payment
    ZarinPal-->>Backend: Verification result
    Backend->>Backend: Update order status
    Backend-->>Frontend: Payment confirmation
```

---

## 📝 PAGINATION

All list endpoints support pagination:
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

Response format:
```json
{
  "count": 150,
  "next": "url_to_next_page",
  "previous": "url_to_previous_page",
  "results": [...]
}
```

---

## ⚠️ ERROR HANDLING

Standard error response format:
```json
{
  "error": true,
  "message": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": {
    "field_name": ["Error description"]
  }
}
```

Common HTTP Status Codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (e.g., duplicate entry)
- `500`: Internal Server Error

---

## 🔑 RATE LIMITING

- **Anonymous users**: 100 requests/hour
- **Authenticated users**: 1000 requests/hour
- **OTP endpoints**: 5 requests/hour per mobile number

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1644678000
```
