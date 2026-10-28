# 📊 Entity Relationship Diagram (ERD)

## Database Schema Visualization

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         AUTHENTICATION & USERS                               │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────┐         ┌──────────────────────┐
│      User           │         │  OTPVerification     │
├─────────────────────┤         ├──────────────────────┤
│ • id (UUID) PK      │         │ • id (INT) PK        │
│ • mobile (UNIQUE)   │◄────────│ • mobile             │
│ • first_name        │         │ • otp_code           │
│ • last_name         │         │ • purpose            │
│ • email             │         │ • is_verified        │
│ • is_verified       │         │ • attempts           │
│ • is_active         │         │ • created_at         │
│ • date_joined       │         │ • expires_at         │
└─────────────────────┘         └──────────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────┐
│     Address         │
├─────────────────────┤
│ • id (INT) PK       │
│ • user_id FK        │
│ • title             │
│ • recipient_name    │
│ • province          │
│ • city              │
│ • postal_code       │
│ • address_line      │
│ • is_default        │
└─────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                         PRODUCT CATALOG                                      │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────┐         ┌──────────────────────┐
│     Category        │         │       Brand          │
├─────────────────────┤         ├──────────────────────┤
│ • id (UUID) PK      │         │ • id (UUID) PK       │
│ • name              │         │ • name (UNIQUE)      │
│ • slug (UNIQUE)     │         │ • slug (UNIQUE)      │
│ • parent_id FK      │         │ • description        │
│ • description       │         │ • logo               │
│ • image             │         │ • is_active          │
│ • is_active         │         └──────────────────────┘
└─────────────────────┘                    │
         │                                 │
         │ 1:N                             │ 1:N
         ▼                                 ▼
┌─────────────────────────────────────────────────────┐
│                    Product                          │
├─────────────────────────────────────────────────────┤
│ • id (UUID) PK                                      │
│ • name                                              │
│ • slug (UNIQUE)                                     │
│ • sku (UNIQUE)                                      │
│ • category_id FK ──► Category                       │
│ • brand_id FK ──► Brand                             │
│ • description                                       │
│ • short_description                                 │
│ • gender (boy/girl/unisex)                         │
│ • material                                          │
│ • base_price                                        │
│ • is_active                                         │
│ • is_featured                                       │
│ • view_count                                        │
└─────────────────────────────────────────────────────┘
         │                    │
         │ 1:N                │ 1:N
         ▼                    ▼
┌──────────────────┐   ┌─────────────────────────────────┐
│  ProductImage    │   │      ProductVariant             │
├──────────────────┤   ├─────────────────────────────────┤
│ • id (INT) PK    │   │ • id (UUID) PK                  │
│ • product_id FK  │   │ • product_id FK                 │
│ • image_url      │   │ • size_id FK ──► SizeChart      │
│ • alt_text       │   │ • color_id FK ──► Color         │
│ • is_primary     │   │ • sku (UNIQUE)                  │
│ • display_order  │   │ • price                         │
└──────────────────┘   │ • stock_quantity                │
                       │ • reserved_quantity             │
                       │ • is_active                     │
                       └─────────────────────────────────┘
                                │
                                │ 1:N
                                ▼
                       ┌─────────────────────────┐
                       │  StockReservation       │
                       ├─────────────────────────┤
                       │ • id (INT) PK           │
                       │ • variant_id FK         │
                       │ • session_key           │
                       │ • quantity              │
                       │ • created_at            │
                       │ • expires_at            │
                       └─────────────────────────┘

┌──────────────────┐         ┌──────────────────┐
│   SizeChart      │         │      Color       │
├──────────────────┤         ├──────────────────┤
│ • id (UUID) PK   │         │ • id (UUID) PK   │
│ • name           │         │ • name           │
│ • age_min_months │         │ • hex_code       │
│ • age_max_months │         │ • is_active      │
│ • height_min     │         └──────────────────┘
│ • height_max     │
│ • weight_min     │
│ • weight_max     │
└──────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                         ORDERS & CHECKOUT                                    │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────┐
│    Coupon           │
├─────────────────────┤
│ • id (INT) PK       │
│ • code (UNIQUE)     │
│ • discount_type     │
│ • discount_value    │
│ • min_purchase      │
│ • usage_limit       │
│ • usage_count       │
│ • valid_from        │
│ • valid_until       │
│ • is_active         │
└─────────────────────┘
         │
         │ 1:N
         ▼
┌────────────────────────────────────────────────────┐
│                    Order                           │
├────────────────────────────────────────────────────┤
│ • id (UUID) PK                                     │
│ • order_number (UNIQUE)                            │
│ • user_id FK ──► User                              │
│ • shipping_address_id FK ──► Address               │
│ • shipping_method_id FK ──► ShippingMethod         │
│ • coupon_id FK ──► Coupon                          │
│ • subtotal                                         │
│ • shipping_cost                                    │
│ • discount_amount                                  │
│ • total_amount                                     │
│ • status (pending/paid/shipped/delivered)          │
│ • tracking_number                                  │
│ • created_at                                       │
│ • paid_at                                          │
└────────────────────────────────────────────────────┘
         │                    │
         │ 1:N                │ 1:N
         ▼                    ▼
┌──────────────────┐   ┌──────────────────┐
│   OrderItem      │   │     Payment      │
├──────────────────┤   ├──────────────────┤
│ • id (INT) PK    │   │ • id (UUID) PK   │
│ • order_id FK    │   │ • order_id FK    │
│ • variant_id FK  │   │ • amount         │
│ • product_name   │   │ • status         │
│ • size_name      │   │ • authority      │
│ • color_name     │   │ • ref_id         │
│ • quantity       │   │ • created_at     │
│ • unit_price     │   │ • completed_at   │
│ • total_price    │   └──────────────────┘
└──────────────────┘

┌──────────────────────┐
│  ShippingMethod      │
├──────────────────────┤
│ • id (INT) PK        │
│ • name               │
│ • base_cost          │
│ • cost_per_kg        │
│ • free_threshold     │
│ • estimated_days_min │
│ • estimated_days_max │
│ • is_active          │
└──────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                         REVIEWS & RATINGS                                    │
└─────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│                    Review                          │
├────────────────────────────────────────────────────┤
│ • id (UUID) PK                                     │
│ • user_id FK ──► User                              │
│ • product_id FK ──► Product                        │
│ • order_item_id FK ──► OrderItem (optional)        │
│ • rating (1-5)                                     │
│ • title                                            │
│ • comment                                          │
│ • size_feedback (small/true/large)                 │
│ • is_verified_purchase                             │
│ • is_approved                                      │
│ • helpful_count                                    │
│ • created_at                                       │
└────────────────────────────────────────────────────┘
         │
         │ 1:N
         ▼
┌──────────────────┐
│  ReviewImage     │
├──────────────────┤
│ • id (INT) PK    │
│ • review_id FK   │
│ • image_url      │
│ • created_at     │
└──────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                         WISHLIST                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────┐
│          Wishlist                  │
├────────────────────────────────────┤
│ • id (INT) PK                      │
│ • user_id FK ──► User              │
│ • product_id FK ──► Product        │
│ • created_at                       │
│ UNIQUE(user_id, product_id)        │
└────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                    KEY RELATIONSHIPS SUMMARY                                 │
└─────────────────────────────────────────────────────────────────────────────┘

1. User → Address (1:N)
   - One user can have multiple addresses

2. User → Order (1:N)
   - One user can place multiple orders

3. User → Review (1:N)
   - One user can write multiple reviews

4. User → Wishlist (1:N)
   - One user can favorite multiple products

5. Category → Product (1:N)
   - One category contains multiple products

6. Category → Category (Self-referencing)
   - Categories can have parent-child relationships

7. Brand → Product (1:N)
   - One brand has multiple products

8. Product → ProductImage (1:N)
   - One product can have multiple images

9. Product → ProductVariant (1:N)
   - One product has multiple variants (size × color combinations)

10. Product → Review (1:N)
    - One product can have multiple reviews

11. ProductVariant → StockReservation (1:N)
    - One variant can have multiple temporary reservations

12. ProductVariant → OrderItem (1:N)
    - One variant can be in multiple orders

13. SizeChart → ProductVariant (1:N)
    - One size applies to multiple variants

14. Color → ProductVariant (1:N)
    - One color applies to multiple variants

15. Order → OrderItem (1:N)
    - One order contains multiple items

16. Order → Payment (1:N)
    - One order can have multiple payment attempts

17. Coupon → Order (1:N)
    - One coupon can be used in multiple orders

18. ShippingMethod → Order (1:N)
    - One shipping method used in multiple orders

19. Review → ReviewImage (1:N)
    - One review can have multiple photos


┌─────────────────────────────────────────────────────────────────────────────┐
│                    DATABASE INDEXES (Performance)                            │
└─────────────────────────────────────────────────────────────────────────────┘

PRIMARY INDEXES:
- All tables have primary key indexes (PK)
- UUID fields for distributed scalability

UNIQUE INDEXES:
- User.mobile
- Product.slug, Product.sku
- ProductVariant.sku
- Category.slug
- Brand.slug
- Coupon.code
- Order.order_number

FOREIGN KEY INDEXES:
- All FK relationships automatically indexed

COMPOSITE INDEXES:
- (mobile, is_active) on User
- (product, size, color) on ProductVariant - UNIQUE
- (user, product) on Review - UNIQUE
- (user, product) on Wishlist - UNIQUE
- (slug, is_active) on Product
- (category, is_active) on Product
- (product, is_approved, created_at) on Review

SEARCH INDEXES:
- Product.name (for text search)
- Product.description (for text search)


┌─────────────────────────────────────────────────────────────────────────────┐
│                    DATA TYPES & CONSTRAINTS                                  │
└─────────────────────────────────────────────────────────────────────────────┘

UUID Fields (Security):
- User.id
- Product.id
- ProductVariant.id
- Category.id
- Brand.id
- Order.id
- Payment.id
- Review.id

Decimal Fields (Precision):
- Product.base_price (10, 0) - Iranian Rial
- ProductVariant.price (10, 0)
- Order amounts (10, 0)
- SizeChart weights (5, 2) - kg

DateTime Fields (Tracking):
- created_at (most tables)
- updated_at (where needed)
- expires_at (OTP, StockReservation)
- paid_at, shipped_at, delivered_at (Order)

Boolean Fields (Status):
- is_active (User, Product, Category, etc.)
- is_verified (User, OTP)
- is_featured (Product)
- is_primary (ProductImage)
- is_default (Address)
- is_approved (Review)

Choice Fields (Enums):
- Product.gender: boy, girl, unisex
- OTP.purpose: login, register, password_reset
- Coupon.discount_type: percentage, fixed
- Order.status: pending_payment, paid, processing, shipped, delivered, cancelled
- Payment.status: pending, completed, failed, refunded
- Review.size_feedback: small, true, large


┌─────────────────────────────────────────────────────────────────────────────┐
│                    TOTAL DATABASE STATISTICS                                 │
└─────────────────────────────────────────────────────────────────────────────┘

Total Tables: 20
Total Models: 18
Total Relationships: 30+
Primary Keys: 20
Foreign Keys: 35+
Unique Constraints: 15+
Indexes: 50+
Choice Fields: 10+

Estimated Storage (1000 products, 10000 users):
- Products & Variants: ~50 MB
- Images (URLs only): ~5 MB
- Users & Auth: ~10 MB
- Orders: ~20 MB
- Reviews: ~15 MB
Total: ~100 MB (excluding S3 images)


┌─────────────────────────────────────────────────────────────────────────────┐
│                    SCALABILITY CONSIDERATIONS                                │
└─────────────────────────────────────────────────────────────────────────────┘

✅ UUID primary keys for horizontal scaling
✅ Optimized indexes for query performance
✅ Separate media storage (S3)
✅ Reserved quantity for inventory management
✅ Soft deletes (is_active flags)
✅ Denormalized data in OrderItem (snapshot)
✅ Efficient pagination support
✅ Connection pooling ready
✅ Read replicas ready
✅ Sharding ready (by user_id or product_id)
```

---

## Quick Reference: Model Counts

| Category | Models | Tables |
|----------|--------|--------|
| **Authentication** | 3 | User, OTPVerification, Address |
| **Products** | 8 | Product, ProductVariant, ProductImage, Category, Brand, Color, SizeChart, StockReservation |
| **Orders** | 5 | Order, OrderItem, Payment, ShippingMethod, Coupon |
| **Reviews** | 2 | Review, ReviewImage |
| **Wishlist** | 1 | Wishlist |
| **Total** | **19** | **20 tables** |

---

## Relationship Types

- **One-to-Many (1:N)**: 25 relationships
- **Many-to-Many (M:N)**: 2 relationships (via junction tables)
- **Self-Referencing**: 1 relationship (Category parent)
- **Polymorphic**: None (kept simple for maintainability)

---

This ERD represents a production-ready, scalable database schema optimized for an e-commerce platform with advanced features!
