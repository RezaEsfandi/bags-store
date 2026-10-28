'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Search, ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLilaStore } from '@/store/lila-store'
import { formatPrice } from '@/lib/lila/catalog'
import { useCatalog,useStoreConfig } from './CatalogProvider'
import { isLocalMedia } from '@/lib/lila/api-catalog'
import { cartTotals, filterProducts } from '@/lib/lila/commerce'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from './ProductCard'
import { CartLines } from './CartLines'
import { Gallery } from './Gallery'
import { PurchasePanel } from './PurchasePanel'

export function ShoppingOverlays() {
  const {categories}=useCatalog(),{data:config}=useStoreConfig()
  const router = useRouter()
  const {
      cart,
      products,
      cartOpen,
      searchOpen,
      quickView,
      setCartOpen,
      setSearchOpen,
      setQuickView,
    } = useLilaStore(),
    [search, setSearch] = useState('')
  const totals = cartTotals(cart, products),
    product = products.find((p) => p.slug === quickView),
    results = search.trim()
      ? filterProducts(products, { search }).slice(0, 5)
      : []
  return (
    <>
      <Dialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="کیف بعدی‌ات رو پیدا کن"
        description="جستجو بین همهٔ مدل‌های لیلا"
        className="search-dialog"
      >
        <form
          action="/shop"
          onSubmit={(event) => {
            event.preventDefault()
            const query = search.trim()
            router.push(
              query ? `/shop?search=${encodeURIComponent(query)}` : '/shop',
            )
            setSearchOpen(false)
          }}
        >
          <div className="search-input">
            <Search size={21} />
            <input
              name="search"
              aria-label="جستجوی کیف"
              data-autofocus
              placeholder="دنبال چه کیفی می‌گردی؟"
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="submit"
              className="icon-button"
              aria-label="دیدن نتایج جستجو"
            >
              <ArrowLeft size={20} />
            </button>
          </div>
        </form>
        {!search.trim() ? (
          <div className="search-suggestions">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/category/${c.id}`}
                onClick={() => setSearchOpen(false)}
              >
                {c.name}
              </Link>
            ))}
          </div>
        ) : (
          <div className="search-results">
            {results.length ? (
              results.map((p) => (
                <Link
                  href={`/shop/${p.slug}`}
                  key={p.id}
                  aria-label={p.name}
                  className="search-result"
                  onClick={() => setSearchOpen(false)}
                >
                  <Image src={p.images[0]} unoptimized={isLocalMedia(p.images[0])} alt="" width={64} height={75} />
                  <div>
                    <h3>{p.name}</h3>
                    <p>{formatPrice(p.price)} تومان</p>
                  </div>
                </Link>
              ))
            ) : (
              <p className="muted-copy">
                با این عبارت کیفی پیدا نکردیم؛ یه اسم دیگه امتحان کن.
              </p>
            )}
            {results.length > 0 && (
              <Link
                href={`/shop?search=${encodeURIComponent(search)}`}
                onClick={() => setSearchOpen(false)}
                className="view-all"
              >
                همهٔ نتیجه‌ها
                <ArrowLeft size={14} />
              </Link>
            )}
          </div>
        )}
      </Dialog>
      <Dialog
        open={cartOpen}
        onOpenChange={setCartOpen}
        title="سبد قشنگت"
        description={`${totals.count.toLocaleString('fa-IR')} انتخاب دوست‌داشتنی`}
        drawer
        className="cart-drawer"
      >
        {cart.length ? (
          <>
            <div className="drawer-cart-scroll">
              <CartLines compact onNavigate={() => setCartOpen(false)} />
            </div>
            <div className="drawer-cart-bottom">
              <div>
                <span>جمع سبد خرید</span>
                <strong>
                  {formatPrice(totals.subtotal)} <small>تومان</small>
                </strong>
              </div>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="lila-button button-primary full-width"
              >
                ادامهٔ خرید
                <ArrowLeft size={17} />
              </Link>
              <Link
                href="/cart"
                className="drawer-cart-link"
                onClick={() => setCartOpen(false)}
              >
                دیدن و ویرایش سبد
              </Link>
              <p className="muted-copy">
                {config?.demo_mode?'در محیط توسعه، پرداخت از درگاه آزمایشی انجام می‌شود.':'هزینهٔ ارسال و مبلغ نهایی در مرحلهٔ ثبت سفارش مشخص می‌شود.'}
              </p>
            </div>
          </>
        ) : (
          <div
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setCartOpen(false)
            }}
          >
            <EmptyState
              title="سبدت منتظر یه انتخاب قشنگه"
              description="یه کیف خوشگل پیدا کن و اینجا نگهش دار."
              icon="♧"
            />
          </div>
        )}
      </Dialog>
      <Dialog
        open={!!product}
        onOpenChange={(open) => {
          if (!open) setQuickView(null)
        }}
        title="یه نگاه نزدیک‌تر"
        description="رنگ دلخواهت رو انتخاب کن"
        className="quick-view-dialog"
      >
        {product && (
          <>
            <div className="quick-view-grid">
              <Gallery key={product.id} product={product} compact />
              <PurchasePanel
                key={`${product.id}-purchase`}
                product={product}
                compact
              />
            </div>
            <Link
              className="quick-detail-link"
              href={`/shop/${product.slug}`}
              onClick={() => setQuickView(null)}
            >
              همهٔ جزئیات این کیف
              <ArrowLeft size={16} />
            </Link>
          </>
        )}
      </Dialog>
    </>
  )
}
