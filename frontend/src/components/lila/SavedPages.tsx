'use client'
import Link from 'next/link'
import { ChevronLeft, ArrowLeft } from 'lucide-react'
import { useLilaStore } from '@/store/lila-store'
import { CatalogStatus } from './CatalogProvider'
import { ShoppingNotice } from './ShoppingNotice'
import { useHydrated } from '@/lib/use-hydrated'
import { ProductGrid, EmptyState } from './ProductCard'
import { CartLines, CartSummary } from './CartLines'
export function WishlistPage() {
  const products=useLilaStore(s=>s.products)
  const wishlist = useLilaStore((s) => s.wishlist),
    hydrated = useHydrated(),
    saved = products.filter((p) => wishlist.includes(p.id))
  return (
    <div className="container-lila page-container">
      <CatalogStatus/><ShoppingNotice/>
      <div className="breadcrumb">
        <Link href="/">خانه</Link>
        <ChevronLeft size={12} />
        <span>علاقه‌مندی‌ها</span>
      </div>
      <div className="page-heading">
        <h1>لیست دلخواهت</h1>
        <p>کیف‌هایی که یه گوشه از دلت جا گرفتن.</p>
      </div>
      {!hydrated ? (
        <p className="muted-copy">داریم انتخاب‌هات رو میاریم…</p>
      ) : saved.length ? (
        <ProductGrid products={saved} />
      ) : (
        <EmptyState
          title="اینجا جای دوست‌داشتنی‌هاست"
          description="قلب کنار هر کیف رو لمس کن تا توی این لیست نگهش داریم."
        />
      )}
    </div>
  )
}
export function CartPage() {
  const cart = useLilaStore((s) => s.cart),
    hydrated = useHydrated()
  return (
    <div className="container-lila page-container">
      <CatalogStatus/><ShoppingNotice/>
      <div className="breadcrumb">
        <Link href="/">خانه</Link>
        <ChevronLeft size={12} />
        <span>سبد خرید</span>
      </div>
      <div className="page-heading">
        <h1>سبد خریدت</h1>
        <p>انتخاب‌های قشنگت، کنار هم.</p>
      </div>
      {!hydrated ? (
        <p className="muted-copy">داریم سبدت رو آماده می‌کنیم…</p>
      ) : cart.length ? (
        <div className="cart-page-grid">
          <div>
            <CartLines />
            <Link className="continue-shopping" href="/shop">
              یه نگاه دیگه به کیف‌ها
              <ArrowLeft size={16} />
            </Link>
          </div>
          <CartSummary />
        </div>
      ) : (
        <EmptyState
          title="سبدت هنوز خالیه"
          description="یه کیف قشنگ منتظرته؛ بریم پیداش کنیم؟"
          icon="♧"
        />
      )}
    </div>
  )
}
