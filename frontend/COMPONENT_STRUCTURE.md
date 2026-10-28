# Frontend Architecture - Next.js 14+ with App Router

> **Historical architecture note**  
> This document describes the original frontend design sketch and may not match the current `src/app` tree. Use `frontend/README.md`, the current source tree, and CI/build output as the source of truth.
>

## 📁 Project Structure

```
frontend/
├── app/                          # Next.js App Router (v14+)
│   ├── (auth)/                   # Auth route group (separate layout)
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── layout.tsx            # Minimal layout for auth pages
│   │
│   ├── (shop)/                   # Main shop route group
│   │   ├── page.tsx              # Home page
│   │   ├── products/
│   │   │   ├── page.tsx          # Product listing with filters
│   │   │   └── [slug]/
│   │   │       └── page.tsx      # Product detail page
│   │   ├── categories/
│   │   │   └── [slug]/
│   │   │       └── page.tsx      # Category page
│   │   ├── cart/
│   │   │   └── page.tsx          # Shopping cart
│   │   ├── checkout/
│   │   │   └── page.tsx          # Checkout page
│   │   └── layout.tsx            # Main layout (header, footer)
│   │
│   ├── (account)/                # User account route group
│   │   ├── dashboard/
│   │   │   └── page.tsx          # User dashboard
│   │   ├── orders/
│   │   │   ├── page.tsx          # Order history
│   │   │   └── [orderNumber]/
│   │   │       └── page.tsx      # Order detail
│   │   ├── addresses/
│   │   │   └── page.tsx          # Address management
│   │   ├── wishlist/
│   │   │   └── page.tsx          # Wishlist
│   │   └── layout.tsx            # Account layout (sidebar)
│   │
│   ├── (admin)/                  # Admin route group
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── orders/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   └── layout.tsx            # Admin layout
│   │
│   ├── payment/
│   │   └── callback/
│   │       └── page.tsx          # Payment callback handler
│   │
│   ├── api/                      # Next.js API routes (optional)
│   │   └── revalidate/
│   │       └── route.ts          # On-demand revalidation
│   │
│   ├── layout.tsx                # Root layout
│   ├── loading.tsx               # Global loading UI
│   ├── error.tsx                 # Global error UI
│   └── not-found.tsx             # 404 page
│
├── components/                   # React components
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── MobileNav.tsx
│   │   └── SearchBar.tsx
│   │
│   ├── product/
│   │   ├── ProductCard.tsx
│   │   ├── ProductGrid.tsx
│   │   ├── ProductGallery.tsx    # Image carousel
│   │   ├── ProductVariantSelector.tsx
│   │   ├── SizeGuide.tsx
│   │   ├── AddToCartButton.tsx
│   │   └── SimilarProducts.tsx
│   │
│   ├── filter/
│   │   ├── FilterSidebar.tsx
│   │   ├── PriceRangeFilter.tsx
│   │   ├── CategoryFilter.tsx
│   │   └── ColorFilter.tsx
│   │
│   ├── cart/
│   │   ├── CartDrawer.tsx        # Slide-out cart
│   │   ├── CartItem.tsx
│   │   ├── CartSummary.tsx
│   │   └── CouponInput.tsx
│   │
│   ├── checkout/
│   │   ├── CheckoutSteps.tsx
│   │   ├── AddressSelector.tsx
│   │   ├── ShippingMethodSelector.tsx
│   │   └── OrderSummary.tsx
│   │
│   ├── review/
│   │   ├── ReviewList.tsx
│   │   ├── ReviewCard.tsx
│   │   ├── ReviewForm.tsx
│   │   ├── RatingStars.tsx
│   │   └── ReviewImages.tsx
│   │
│   ├── auth/
│   │   ├── OTPForm.tsx
│   │   ├── MobileInput.tsx
│   │   └── ProtectedRoute.tsx
│   │
│   ├── admin/
│   │   ├── AdminSidebar.tsx
│   │   ├── DashboardStats.tsx
│   │   ├── OrderTable.tsx
│   │   ├── ProductForm.tsx
│   │   └── InventoryManager.tsx
│   │
│   └── ui/                       # Reusable UI components
│       ├── Button.tsx
│       ├── Input.tsx
│       ├── Select.tsx
│       ├── Modal.tsx
│       ├── Drawer.tsx
│       ├── Badge.tsx
│       ├── Card.tsx
│       ├── Skeleton.tsx
│       ├── Toast.tsx
│       └── Loading.tsx
│
├── lib/                          # Utilities and configurations
│   ├── api/
│   │   ├── client.ts             # Axios/Fetch client
│   │   ├── auth.ts               # Auth API calls
│   │   ├── products.ts           # Product API calls
│   │   ├── orders.ts             # Order API calls
│   │   └── payments.ts           # Payment API calls
│   │
│   ├── hooks/                    # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useCart.ts
│   │   ├── useProducts.ts
│   │   ├── useDebounce.ts
│   │   └── useInfiniteScroll.ts
│   │
│   ├── store/                    # Zustand store
│   │   ├── authStore.ts
│   │   ├── cartStore.ts
│   │   └── uiStore.ts
│   │
│   ├── utils/
│   │   ├── format.ts             # Price, date formatting
│   │   ├── validation.ts         # Form validation
│   │   ├── seo.ts                # SEO helpers
│   │   └── storage.ts            # LocalStorage helpers
│   │
│   └── constants/
│       ├── api.ts                # API endpoints
│       ├── routes.ts             # App routes
│       └── config.ts             # App configuration
│
├── types/                        # TypeScript definitions
│   ├── product.ts
│   ├── user.ts
│   ├── order.ts
│   ├── cart.ts
│   └── api.ts
│
├── styles/
│   └── globals.css               # Global Tailwind styles
│
├── public/
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── middleware.ts                 # Auth middleware
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 🎯 Key Component Examples

### 1. Home Page Component
```typescript
// app/(shop)/page.tsx
import { Suspense } from 'react'
import { getFeaturedProducts, getCategories } from '@/lib/api/products'
import ProductGrid from '@/components/product/ProductGrid'
import CategoryList from '@/components/CategoryList'
import HeroSection from '@/components/home/HeroSection'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'KidsStyle - Premium Children\'s Clothing',
  description: 'Shop the best quality children\'s clothing...',
}

export default async function HomePage() {
  // Server-side data fetching
  const [featuredProducts, categories] = await Promise.all([
    getFeaturedProducts(),
    getCategories(),
  ])

  return (
    <main className="min-h-screen">
      <HeroSection />
      
      {/* Categories */}
      <section className="py-8 md:py-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 px-4">
          Shop by Category
        </h2>
        <Suspense fallback={<CategorySkeleton />}>
          <CategoryList categories={categories} />
        </Suspense>
      </section>

      {/* Featured Products */}
      <section className="py-8 md:py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">
            Featured Products
          </h2>
          <Suspense fallback={<ProductGridSkeleton />}>
            <ProductGrid products={featuredProducts} />
          </Suspense>
        </div>
      </section>
    </main>
  )
}
```

### 2. Product Listing Page with Filters
```typescript
// app/(shop)/products/page.tsx
import { Suspense } from 'react'
import { getProducts } from '@/lib/api/products'
import ProductGrid from '@/components/product/ProductGrid'
import FilterSidebar from '@/components/filter/FilterSidebar'
import ProductListingSkeleton from '@/components/skeletons/ProductListingSkeleton'

interface PageProps {
  searchParams: {
    category?: string
    gender?: string
    min_price?: string
    max_price?: string
    search?: string
    page?: string
  }
}

export default async function ProductsPage({ searchParams }: PageProps) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters - Hidden on mobile, drawer on mobile */}
        <aside className="hidden lg:block">
          <FilterSidebar />
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          <Suspense fallback={<ProductListingSkeleton />}>
            <ProductListingContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

async function ProductListingContent({ searchParams }: PageProps) {
  const products = await getProducts(searchParams)
  
  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">
          {products.count} Products Found
        </h1>
        <SortDropdown />
      </div>
      <ProductGrid products={products.results} />
      <Pagination total={products.count} />
    </>
  )
}
```

### 3. Product Detail Page
```typescript
// app/(shop)/products/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { getProductBySlug, getSimilarProducts } from '@/lib/api/products'
import ProductGallery from '@/components/product/ProductGallery'
import ProductVariantSelector from '@/components/product/ProductVariantSelector'
import AddToCartButton from '@/components/product/AddToCartButton'
import ReviewList from '@/components/review/ReviewList'
import SimilarProducts from '@/components/product/SimilarProducts'
import { Metadata } from 'next'

interface PageProps {
  params: { slug: string }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await getProductBySlug(params.slug)
  
  if (!product) return {}
  
  return {
    title: product.meta_title || product.name,
    description: product.meta_description || product.short_description,
    openGraph: {
      title: product.name,
      description: product.short_description,
      images: [product.primary_image],
    },
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const product = await getProductBySlug(params.slug)
  
  if (!product) notFound()

  const similarProducts = await getSimilarProducts(params.slug)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Product Images */}
        <ProductGallery images={product.images} />

        {/* Product Info */}
        <div>
          <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
          <p className="text-gray-600 mb-4">{product.short_description}</p>
          
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center">
              <RatingStars rating={product.average_rating} />
              <span className="ml-2 text-sm text-gray-600">
                ({product.review_count} reviews)
              </span>
            </div>
          </div>

          <div className="text-3xl font-bold mb-6">
            {formatPrice(product.base_price)} <span className="text-sm">Rials</span>
          </div>

          {/* Variant Selector */}
          <ProductVariantSelector 
            variants={product.variants}
            productId={product.id}
          />

          {/* Add to Cart */}
          <AddToCartButton className="w-full mt-6" />

          {/* Product Details */}
          <div className="mt-8 border-t pt-8">
            <h3 className="font-semibold mb-4">Product Details</h3>
            <dl className="space-y-2">
              <div className="flex gap-4">
                <dt className="text-gray-600 w-32">Material:</dt>
                <dd className="font-medium">{product.material}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="text-gray-600 w-32">Gender:</dt>
                <dd className="font-medium capitalize">{product.gender}</dd>
              </div>
            </dl>
          </div>

          {/* Size Guide */}
          <SizeGuideModal />
        </div>
      </div>

      {/* Description */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-4">Description</h2>
        <div className="prose max-w-none">
          {product.description}
        </div>
      </section>

      {/* Reviews */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
        <ReviewList productSlug={params.slug} />
      </section>

      {/* Similar Products */}
      <section>
        <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
        <SimilarProducts products={similarProducts} />
      </section>
    </div>
  )
}
```

### 4. Shopping Cart Component
```typescript
// components/cart/CartDrawer.tsx
'use client'

import { useCart } from '@/lib/hooks/useCart'
import { formatPrice } from '@/lib/utils/format'
import CartItem from './CartItem'
import Button from '../ui/Button'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'

export default function CartDrawer() {
  const { items, subtotal, itemCount, isOpen, closeCart } = useCart()

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-xl font-bold">
                Shopping Cart ({itemCount})
              </h2>
              <button onClick={closeCart} className="p-2">
                <XIcon />
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {items.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500 mb-4">Your cart is empty</p>
                  <Button onClick={closeCart}>Continue Shopping</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <CartItem key={item.id} item={item} />
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t p-4 space-y-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Subtotal:</span>
                  <span>{formatPrice(subtotal)} Rials</span>
                </div>
                <Link href="/checkout" onClick={closeCart}>
                  <Button className="w-full" size="lg">
                    Proceed to Checkout
                  </Button>
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
```

### 5. Checkout Page
```typescript
// app/(shop)/checkout/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/lib/hooks/useCart'
import { useAuth } from '@/lib/hooks/useAuth'
import AddressSelector from '@/components/checkout/AddressSelector'
import ShippingMethodSelector from '@/components/checkout/ShippingMethodSelector'
import OrderSummary from '@/components/checkout/OrderSummary'
import CouponInput from '@/components/cart/CouponInput'
import Button from '@/components/ui/Button'
import { createOrder } from '@/lib/api/orders'

export default function CheckoutPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { items, subtotal } = useCart()
  
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null)
  const [selectedShipping, setSelectedShipping] = useState<number | null>(null)
  const [couponCode, setCouponCode] = useState<string>('')
  const [discount, setDiscount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(false)

  const handleCheckout = async () => {
    if (!selectedAddress || !selectedShipping) {
      toast.error('Please select address and shipping method')
      return
    }

    setIsLoading(true)
    try {
      const { order, payment_url } = await createOrder({
        shipping_address_id: selectedAddress,
        shipping_method_id: selectedShipping,
        coupon_code: couponCode || undefined,
      })

      // Redirect to payment gateway
      window.location.href = payment_url
    } catch (error) {
      toast.error('Failed to create order')
      setIsLoading(false)
    }
  }

  if (!user) {
    router.push('/login?redirect=/checkout')
    return null
  }

  if (items.length === 0) {
    router.push('/products')
    return null
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Address Selection */}
          <section className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">Shipping Address</h2>
            <AddressSelector 
              selected={selectedAddress}
              onSelect={setSelectedAddress}
            />
          </section>

          {/* Shipping Method */}
          <section className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">Shipping Method</h2>
            <ShippingMethodSelector
              cartTotal={subtotal}
              selected={selectedShipping}
              onSelect={setSelectedShipping}
            />
          </section>

          {/* Coupon */}
          <section className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">Discount Code</h2>
            <CouponInput 
              value={couponCode}
              onChange={setCouponCode}
              onApply={setDiscount}
            />
          </section>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-4">
            <h2 className="text-xl font-bold mb-4">Order Summary</h2>
            <OrderSummary 
              subtotal={subtotal}
              shipping={selectedShipping?.cost || 0}
              discount={discount}
            />
            <Button 
              onClick={handleCheckout}
              disabled={isLoading || !selectedAddress || !selectedShipping}
              className="w-full mt-6"
              size="lg"
            >
              {isLoading ? 'Processing...' : 'Complete Purchase'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

## 🎨 UI Component Library with Tailwind

### Button Component
```typescript
// components/ui/Button.tsx
import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils/cn'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:pointer-events-none',
          {
            'bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-600': variant === 'primary',
            'bg-gray-200 text-gray-900 hover:bg-gray-300': variant === 'secondary',
            'border-2 border-blue-600 text-blue-600 hover:bg-blue-50': variant === 'outline',
            'hover:bg-gray-100': variant === 'ghost',
            'px-3 py-1.5 text-sm rounded-md': size === 'sm',
            'px-4 py-2 text-base rounded-lg': size === 'md',
            'px-6 py-3 text-lg rounded-xl': size === 'lg',
          },
          className
        )}
        {...props}
      >
        {isLoading && <Spinner className="mr-2" />}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
export default Button
```

---

## 🔧 State Management with Zustand

### Cart Store
```typescript
// lib/store/cartStore.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types/cart'

interface CartState {
  items: CartItem[]
  isOpen: boolean
  addItem: (item: CartItem) => void
  removeItem: (itemId: string) => void
  updateQuantity: (itemId: string, quantity: number) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  subtotal: () => number
  itemCount: () => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      
      addItem: (item) => set((state) => {
        const existingItem = state.items.find(i => i.variant.id === item.variant.id)
        if (existingItem) {
          return {
            items: state.items.map(i =>
              i.variant.id === item.variant.id
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
          }
        }
        return { items: [...state.items, item] }
      }),
      
      removeItem: (itemId) => set((state) => ({
        items: state.items.filter(i => i.id !== itemId),
      })),
      
      updateQuantity: (itemId, quantity) => set((state) => ({
        items: state.items.map(i =>
          i.id === itemId ? { ...i, quantity } : i
        ),
      })),
      
      clearCart: () => set({ items: [] }),
      
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      
      subtotal: () => {
        const items = get().items
        return items.reduce((sum, item) => sum + (item.variant.price * item.quantity), 0)
      },
      
      itemCount: () => {
        const items = get().items
        return items.reduce((count, item) => count + item.quantity, 0)
      },
    }),
    {
      name: 'cart-storage',
    }
  )
)
```

---

## 🔐 Authentication Middleware

```typescript
// middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value
  const { pathname } = request.nextUrl

  // Protected routes
  const protectedRoutes = ['/checkout', '/dashboard', '/orders', '/wishlist']
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  if (isProtectedRoute && !token) {
    const url = new URL('/login', request.url)
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Admin routes
  if (pathname.startsWith('/admin') && !token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/checkout/:path*', '/dashboard/:path*', '/orders/:path*', '/admin/:path*'],
}
```

---

## 📱 Responsive Design Patterns

### Mobile-First Breakpoints (Tailwind Config)
```javascript
// tailwind.config.ts
export default {
  theme: {
    screens: {
      'sm': '640px',   // Mobile landscape
      'md': '768px',   // Tablet
      'lg': '1024px',  // Desktop
      'xl': '1280px',  // Large desktop
      '2xl': '1536px', // Extra large
    },
  },
}
```

### Example: Responsive Product Grid
```typescript
<div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
  {products.map(product => (
    <ProductCard key={product.id} product={product} />
  ))}
</div>
```

---

This component architecture provides a solid foundation for building a professional, scalable e-commerce platform with excellent UX and performance!
