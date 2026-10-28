'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ShoppingBag, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { isAxiosError } from 'axios'
import CheckoutProgress from '@/components/store/CheckoutProgress'
import OrderSummary from '@/components/store/OrderSummary'
import ProductCarousel from '@/components/store/home/ProductCarousel'
import TrustBenefits from '@/components/store/TrustBenefits'
import { Breadcrumbs, EmptyState, PageHeroBanner, PriceDisplay, QuantitySelector, SectionHeader } from '@/components/store/StorePrimitives'
import { cartAPI, productAPI } from '@/lib/api/endpoints'
import { findCartItemId, resolveMediaUrl, STORE_ASSETS } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'
import { useCartStore, type CartItem } from '@/store/cartStore'

export default function CartPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [pendingItemId, setPendingItemId] = useState<number | null>(null)
  const { items, totalItems, totalPrice, removeItem, updateQuantity, setCart } = useCartStore()
  const { isAuthenticated } = useAuthStore()

  useEffect(() => setMounted(true), [])

  const { data: recommendationsData } = useQuery({
    queryKey: ['cart-recommendations'],
    queryFn: async () => (await productAPI.bestSellers()).data,
    enabled: mounted,
  })
  const recommendations = recommendationsData?.results || recommendationsData || []

  const changeQuantity = async (item: CartItem, quantity: number) => {
    if (quantity < 1 || pendingItemId !== null) return
    setPendingItemId(item.id)
    try {
      if (isAuthenticated) {
        try {
          await cartAPI.updateItem(item.id, quantity)
        } catch (error) {
          if (!isAxiosError(error) || error.response?.status !== 404) throw error
          const response = await cartAPI.addItem(item.variantId, quantity)
          const restoredId = findCartItemId(response.data, item.variantId)
          if (!restoredId) throw new Error('Cart response did not include the restored item')
          const restoredItems = useCartStore.getState().items.map((current) => current.id === item.id ? { ...current, id: restoredId, quantity } : current)
          setCart({ items: restoredItems, total_items: restoredItems.reduce((sum, current) => sum + current.quantity, 0), total_price: restoredItems.reduce((sum, current) => sum + current.price * current.quantity, 0) })
          return
        }
      }
      updateQuantity(item.id, quantity)
    } catch {
      toast.error('تغییر تعداد انجام نشد')
    } finally {
      setPendingItemId(null)
    }
  }

  const removeCartItem = async (item: CartItem) => {
    if (pendingItemId !== null) return
    setPendingItemId(item.id)
    try {
      if (isAuthenticated) {
        try { await cartAPI.removeItem(item.id) } catch (error) {
          if (!isAxiosError(error) || error.response?.status !== 404) throw error
        }
      }
      removeItem(item.id)
      toast.success('محصول از سبد خرید حذف شد')
    } catch {
      toast.error('حذف محصول انجام نشد')
    } finally {
      setPendingItemId(null)
    }
  }

  const handleCheckout = () => router.push(isAuthenticated ? '/checkout' : '/auth/login?redirect=/cart')

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-[1380px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'سبد خرید' }]} className="mb-4" />
        <PageHeroBanner image={STORE_ASSETS.homeHero} eyebrow="یک قدم تا رسیدن انتخاب‌ها" title="سبد خرید شما" description="انتخاب‌هایتان را مرور کنید و با خیال راحت سفارش را کامل کنید." className="min-h-40" />
        <div className="mt-5"><CheckoutProgress current={1} /></div>

        {!mounted ? (
          <div className="mt-7 h-64 animate-pulse rounded-store bg-cream-100" aria-label="در حال بارگذاری سبد خرید" />
        ) : items.length === 0 ? (
          <div className="mt-7"><EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="سبد خریدتان خالی است" description="هنوز انتخابی برای کوچولوی دوست‌داشتنی‌تان به سبد اضافه نکرده‌اید." action={<Link href="/products" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">مشاهده محصولات <ArrowLeft className="h-4 w-4" /></Link>} /></div>
        ) : (
          <>
            <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <section aria-label="محصولات سبد خرید" className="space-y-3">
                {items.map((item, index) => (
                  <article key={item.id} data-testid={`cart-item-${item.id}`} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 rounded-store border border-line bg-white p-3 shadow-sm sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:p-4">
                    <Link href={item.slug ? `/products/${item.slug}` : '/products'} aria-label={`مشاهده ${item.productName}`} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-line bg-cream-100">
                      <Image src={resolveMediaUrl(item.image)} alt={item.productName} fill priority={index === 0} sizes="112px" className="object-cover" />
                    </Link>
                    <div className="min-w-0 py-1">
                      <Link href={item.slug ? `/products/${item.slug}` : '/products'} className="font-black text-ink transition hover:text-primary-700">{item.productName}</Link>
                      {(item.size || item.color) && <p className="mt-2 text-xs text-ink-muted">{item.size && `سایز: ${item.size}`}{item.size && item.color && ' · '}{item.color && `رنگ: ${item.color}`}</p>}
                      <PriceDisplay price={item.price} className="mt-3 text-sm" />
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-3 border-t border-line pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:border-0 sm:pt-1">
                      <button type="button" aria-label={`حذف ${item.productName} از سبد خرید`} onClick={() => removeCartItem(item)} disabled={pendingItemId === item.id} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600 transition hover:bg-red-50 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
                      <QuantitySelector value={item.quantity} onChange={(value) => changeQuantity(item, value)} disabled={pendingItemId === item.id} />
                      <p className="hidden text-xs font-bold text-ink sm:block">{(item.price * item.quantity).toLocaleString('fa-IR')} تومان</p>
                    </div>
                  </article>
                ))}
              </section>

              <div className="lg:sticky lg:top-40">
                <OrderSummary
                  items={items}
                  subtotal={totalPrice}
                  shipping={0}
                  shippingLabel="در مرحله بعد"
                  discount={0}
                  total={totalPrice}
                  title="جمع سفارش"
                  action={<><button type="button" onClick={handleCheckout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-black text-white transition hover:bg-primary-500">{isAuthenticated ? 'ادامه فرایند خرید' : 'ورود و ادامه خرید'} <ArrowLeft className="h-4 w-4" /></button><Link href="/products" className="mt-3 block text-center text-xs font-bold text-primary-700">ادامه خرید و بازگشت به فروشگاه</Link></>}
                />
              </div>
            </div>

            <div className="mt-7"><TrustBenefits compact /></div>
          </>
        )}
      </div>

      {mounted && recommendations.length > 0 && (
        <section className="mt-12 border-y border-line bg-cream-100 py-12">
          <div className="mx-auto max-w-[1380px] px-4 lg:px-8"><SectionHeader title="شاید این‌ها را هم دوست داشته باشید" subtitle="چند انتخاب تکمیلی برای سبد کوچولوی شما" align="start" /><ProductCarousel products={recommendations} /></div>
        </section>
      )}
    </div>
  )
}
