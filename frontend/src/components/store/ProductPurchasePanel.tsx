'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Heart, Minus, Plus, Ruler, ShoppingBag, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { PriceDisplay, RatingDisplay } from '@/components/store/StorePrimitives'
import { cartAPI, wishlistAPI } from '@/lib/api/endpoints'
import { findCartItemId, resolveMediaUrl } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'

type Option = { id?: number; name: string; hex_code?: string }

export type ProductVariant = {
  id: number
  sku?: string
  size?: Option | null
  color?: Option | null
  price: number | string
  compare_at_price?: number | string | null
  stock?: number
  available_stock?: number
  is_in_stock?: boolean
  is_active?: boolean
}

export type PurchaseProduct = {
  id: number
  name: string
  slug: string
  short_description?: string
  brand?: { name?: string } | null
  images?: Array<{ image?: string; is_primary?: boolean }>
  variants?: ProductVariant[]
  base_price?: number | string
  rating?: number | string
  average_rating?: number | string
  reviews_count?: number
}

export function resolveSelectedVariant(variants: ProductVariant[], size: string, color: string) {
  return variants.find((variant) => variant.is_active !== false && (variant.size?.name || '') === size && (variant.color?.name || '') === color)
}

function getAvailableStock(variant?: ProductVariant) {
  return Math.max(0, variant?.available_stock ?? variant?.stock ?? 0)
}

export default function ProductPurchasePanel({ product, compact = false, onPurchased }: { product: PurchaseProduct; compact?: boolean; onPurchased?: () => void }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const addLocalItem = useCartStore((state) => state.addItem)
  const { isAuthenticated } = useAuthStore()
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [quantity, setQuantity] = useState(1)
  const variants = useMemo(() => (product.variants || []).filter((variant) => variant.is_active !== false), [product.variants])
  const sizes = useMemo(() => Array.from(new Set(variants.map((variant) => variant.size?.name).filter((value): value is string => Boolean(value)))), [variants])
  const colors = useMemo(() => {
    const unique = new Map<string, Option>()
    variants.forEach((variant) => { if (variant.color?.name) unique.set(variant.color.name, variant.color) })
    return Array.from(unique.values())
  }, [variants])
  const selectedVariant = resolveSelectedVariant(variants, selectedSize, selectedColor)
  const selectedStock = getAvailableStock(selectedVariant)
  const hasCompleteSelection = Boolean(selectedVariant || ((sizes.length === 0 || selectedSize) && (colors.length === 0 || selectedColor)))
  const canPurchase = Boolean(selectedVariant && selectedStock > 0 && quantity <= selectedStock)
  const availableVariants = variants.filter((variant) => getAvailableStock(variant) > 0)
  const prices = (availableVariants.length ? availableVariants : variants).map((variant) => Number(variant.price)).filter(Number.isFinite)
  const currentPrice = selectedVariant?.price ?? (prices.length ? Math.min(...prices) : product.base_price || 0)

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => (await wishlistAPI.list()).data,
    enabled: isAuthenticated,
  })
  const wishlistItems = wishlistData?.results || wishlistData || []
  const wishlistItem = wishlistItems.find((item: { product?: { id?: number } }) => item.product?.id === product.id)
  const wishlistMutation = useMutation({
    mutationFn: async () => wishlistItem ? wishlistAPI.remove(wishlistItem.id) : wishlistAPI.add(product.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] })
      toast.success(wishlistItem ? 'از علاقه‌مندی‌ها حذف شد' : 'به علاقه‌مندی‌ها اضافه شد')
    },
    onError: () => toast.error('تغییر علاقه‌مندی انجام نشد'),
  })

  const cartMutation = useMutation({
    mutationFn: async ({ variant, requestedQuantity }: { variant: ProductVariant; requestedQuantity: number }) => {
      if (!isAuthenticated) return { variant, requestedQuantity, cartItemId: variant.id }
      const response = await cartAPI.addItem(variant.id, requestedQuantity)
      const cartItemId = findCartItemId(response.data, variant.id)
      if (!cartItemId) throw new Error('Cart response did not include the added item')
      return { variant, requestedQuantity, cartItemId }
    },
    onSuccess: ({ variant, requestedQuantity, cartItemId }) => {
      addLocalItem({
        id: cartItemId,
        variantId: variant.id,
        slug: product.slug,
        productName: product.name,
        name: product.name,
        price: Number(variant.price),
        quantity: requestedQuantity,
        image: resolveMediaUrl(product.images?.find((image) => image.is_primary)?.image || product.images?.[0]?.image),
        size: variant.size?.name,
        color: variant.color?.name,
        variant: { size: variant.size?.name, color: variant.color?.name },
      })
      queryClient.invalidateQueries({ queryKey: ['cart'] })
      toast.success('محصول به سبد خرید اضافه شد')
      onPurchased?.()
    },
    onError: () => toast.error('افزودن به سبد خرید انجام نشد'),
  })

  const purchase = async (buyNow = false) => {
    if (!selectedVariant || !canPurchase) return
    await cartMutation.mutateAsync({ variant: selectedVariant, requestedQuantity: quantity })
    if (buyNow) router.push('/cart')
  }

  const toggleWishlist = () => {
    if (!isAuthenticated) {
      toast.error('برای استفاده از علاقه‌مندی‌ها وارد حساب شوید')
      return
    }
    wishlistMutation.mutate()
  }

  return (
    <section className={`rounded-store border border-line bg-white ${compact ? 'p-4' : 'p-5 shadow-card md:p-7'}`} aria-label="انتخاب و خرید محصول">
      {!compact && (
        <div>
          {product.brand?.name && <p className="text-xs font-bold text-primary-700">{product.brand.name}</p>}
          <h1 className="mt-2 text-3xl font-black leading-[1.4] text-ink md:text-4xl">{product.name}</h1>
          {product.short_description && <p className="mt-3 text-sm leading-7 text-ink-muted">{product.short_description}</p>}
          <RatingDisplay rating={product.rating ?? product.average_rating ?? 0} count={product.reviews_count} className="mt-4" />
        </div>
      )}

      <div className={`${compact ? '' : 'mt-6 border-y border-line py-5'}`}>
        <PriceDisplay price={currentPrice} oldPrice={selectedVariant?.compare_at_price ? Number(selectedVariant.compare_at_price) : undefined} className="text-xl md:text-2xl" />
        {!selectedVariant && variants.length > 0 && <p className="mt-1 text-[11px] text-ink-muted">قیمت با انتخاب گزینه‌های محصول به‌روز می‌شود.</p>}
      </div>

      {variants.length === 0 ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">این محصول هنوز گزینهٔ فروش فعالی ندارد.</div>
      ) : (
        <>
          {sizes.length > 0 && <fieldset className="mt-6">
            <legend className="mb-3 flex w-full items-center justify-between text-sm font-black text-ink"><span>سایز</span><span className="flex items-center gap-1 text-[11px] font-normal text-primary-700"><Ruler className="h-4 w-4" /> راهنمای سایز</span></legend>
            <div className="flex flex-wrap gap-2">
              {variants.some(variant => !variant.size) && <button type="button" aria-label="سایز پیش‌فرض" aria-pressed={selectedSize === ''} onClick={() => setSelectedSize('')} className="rounded-lg border border-line px-4 py-2.5 text-xs">بدون سایز</button>}
              {sizes.map((size) => <button key={size} type="button" aria-label={`سایز ${size}`} aria-pressed={selectedSize === size} onClick={() => setSelectedSize(size)} className={`rounded-lg border px-4 py-2.5 text-xs font-bold transition ${selectedSize === size ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-line bg-white text-ink-muted hover:border-primary-300'}`}>{size}</button>)}
            </div>
          </fieldset>}

          {colors.length > 0 && <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-black text-ink">رنگ {selectedColor && <span className="mr-2 text-xs font-normal text-ink-muted">{selectedColor}</span>}</legend>
            <div className="flex flex-wrap gap-2.5">
              {variants.some(variant => !variant.color) && <button type="button" aria-label="رنگ پیش‌فرض" aria-pressed={selectedColor === ''} onClick={() => setSelectedColor('')} className="rounded-lg border border-line px-3 py-2 text-xs">بدون رنگ</button>}
              {colors.map((color) => <button key={color.name} type="button" aria-label={`رنگ ${color.name}`} aria-pressed={selectedColor === color.name} onClick={() => setSelectedColor(color.name)} className={`grid h-10 w-10 place-items-center rounded-full border-2 border-white shadow-sm ring-2 transition ${selectedColor === color.name ? 'scale-110 ring-primary-600' : 'ring-line hover:ring-primary-300'}`} style={{ backgroundColor: color.hex_code || '#ddd0c2' }}><span className="sr-only">{color.name}</span></button>)}
            </div>
          </fieldset>}

          {hasCompleteSelection && (
            <p className={`mt-4 text-xs font-bold ${selectedVariant && selectedStock > 0 ? 'text-secondary-700' : 'text-red-600'}`}>
              {selectedVariant ? (selectedStock > 0 ? `موجودی: ${selectedStock.toLocaleString('fa-IR')} عدد` : 'این ترکیب ناموجود است') : 'این ترکیب موجود نیست'}
            </p>
          )}
        </>
      )}

      <div className="mt-6 flex items-stretch gap-3">
        <div className="flex shrink-0 items-center overflow-hidden rounded-xl border border-line bg-white">
          <button type="button" aria-label="کم کردن تعداد" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="grid w-10 place-items-center text-primary-700"><Minus className="h-4 w-4" /></button>
          <span className="grid min-w-9 place-items-center border-x border-line text-sm font-black text-ink">{quantity.toLocaleString('fa-IR')}</span>
          <button type="button" aria-label="زیاد کردن تعداد" onClick={() => setQuantity((value) => Math.min(selectedStock || 1, value + 1))} disabled={!selectedVariant} className="grid w-10 place-items-center text-primary-700 disabled:text-ink-muted"><Plus className="h-4 w-4" /></button>
        </div>
        <button type="button" onClick={() => purchase(false)} disabled={!canPurchase || cartMutation.isPending} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-black text-white transition hover:bg-primary-500 disabled:cursor-not-allowed disabled:bg-stone-300"><ShoppingBag className="h-5 w-5" />افزودن به سبد خرید</button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => purchase(true)} disabled={!canPurchase || cartMutation.isPending} className="flex items-center justify-center gap-2 rounded-xl border border-primary-400 py-3 text-xs font-bold text-primary-700 disabled:border-line disabled:text-ink-muted"><Zap className="h-4 w-4" />خرید سریع</button>
        <button type="button" onClick={toggleWishlist} disabled={wishlistMutation.isPending} className="flex items-center justify-center gap-2 rounded-xl border border-line py-3 text-xs font-bold text-ink-soft"><Heart className={`h-4 w-4 ${wishlistItem ? 'fill-peach-500 text-peach-500' : ''}`} />{wishlistItem ? 'حذف از علاقه‌مندی' : 'افزودن به علاقه‌مندی'}</button>
      </div>
    </section>
  )
}
