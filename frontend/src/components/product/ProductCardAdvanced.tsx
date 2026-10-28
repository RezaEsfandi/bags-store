'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import { Eye, Heart, ShoppingBag } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { PriceDisplay, RatingDisplay } from '@/components/store/StorePrimitives'
import { findCartItemId, resolveMediaUrl } from '@/lib/storefront'
import { cartAPI, wishlistAPI } from '@/lib/api/endpoints'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'

export type StoreProduct = {
  id: number
  name: string
  slug?: string
  short_description?: string
  primary_image?: { image?: string; alt_text?: string } | null
  images?: Array<{ image?: string; alt_text?: string; is_primary?: boolean }>
  brand?: { name?: string } | string | null
  brand_name?: string
  price?: number | string
  min_price?: number | string
  old_price?: number | string | null
  discounted_price?: number | string | null
  discount?: number
  default_variant_id?: number | null
  stock?: number
  total_stock?: number
  rating?: number | string | null
  average_rating?: number | string | null
  reviews_count?: number
  colors?: Array<{ name?: string; hex_code?: string } | string>
  is_new?: boolean
}

type ProductCardProps = {
  product: StoreProduct
  wishlistId?: number
  onWishlistRemoved?: () => void
  onQuickView?: (product: StoreProduct) => void
  className?: string
}

export default function ProductCardAdvanced({ product, wishlistId, onWishlistRemoved, onQuickView, className = '' }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem)
  const { isAuthenticated } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => (await wishlistAPI.list()).data,
    enabled: isAuthenticated && wishlistId === undefined,
  })
  const wishlistItems = wishlistData?.results || wishlistData || []
  const matchedWishlist = wishlistId
    ? { id: wishlistId }
    : wishlistItems.find((item: { product?: { id?: number } }) => item.product?.id === product.id)
  const isWishlisted = Boolean(matchedWishlist)

  const wishlistMutation = useMutation({
    mutationFn: async () => {
      if (matchedWishlist) return wishlistAPI.remove(matchedWishlist.id)
      return wishlistAPI.add(product.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] })
      onWishlistRemoved?.()
      toast.success(matchedWishlist ? 'از علاقه‌مندی‌ها حذف شد' : 'به علاقه‌مندی‌ها اضافه شد')
    },
    onError: () => toast.error('تغییر علاقه‌مندی انجام نشد'),
  })

  const cartMutation = useMutation({
    mutationFn: async (variantId: number) => {
      if (!isAuthenticated) return { variantId, cartItemId: variantId }
      const response = await cartAPI.addItem(variantId, 1)
      const cartItemId = findCartItemId(response.data, variantId)
      if (!cartItemId) throw new Error('Cart response did not include the added item')
      return { variantId, cartItemId }
    },
    onSuccess: ({ variantId, cartItemId }) => {
      addItem({
        id: cartItemId,
        variantId,
        slug: product.slug,
        name: product.name,
        productName: product.name,
        price: Number(currentPrice),
        quantity: 1,
        image,
      })
      toast.success('محصول به سبد خرید اضافه شد')
    },
    onError: () => toast.error('افزودن به سبد خرید انجام نشد'),
  })

  const imageValue = product.primary_image?.image || product.images?.[0]?.image
  const image = resolveMediaUrl(imageValue)
  const currentPrice = product.discounted_price || product.price || product.min_price || 0
  const oldPrice = product.old_price || (product.discount ? product.price : null)
  const rating = product.rating ?? product.average_rating
  const variantId = product.default_variant_id
  const stock = product.total_stock ?? product.stock ?? 0
  const canAddToCart = Boolean(variantId && stock > 0)
  const productHref = `/products/${product.slug || product.id}`

  const toggleWishlist = () => {
    if (!isAuthenticated) {
      toast.error('برای استفاده از علاقه‌مندی‌ها وارد حساب شوید')
      return
    }
    wishlistMutation.mutate()
  }

  const handleAddToCart = () => {
    if (!variantId) return
    cartMutation.mutate(variantId)
  }

  return (
    <article className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-store border border-line bg-white transition duration-300 hover:-translate-y-1 hover:shadow-card ${className}`}>
      <div className="relative aspect-[4/5] overflow-hidden bg-cream-100">
        <Link href={productHref} aria-hidden="true" tabIndex={-1} className="relative block h-full">
          <Image src={image} alt={product.primary_image?.alt_text || product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px" className="object-cover transition duration-500 group-hover:scale-[1.035]" />
        </Link>
        <button
          type="button"
          aria-label={isWishlisted ? `حذف ${product.name} از علاقه‌مندی‌ها` : `افزودن ${product.name} به علاقه‌مندی‌ها`}
          onClick={toggleWishlist}
          disabled={wishlistMutation.isPending}
          className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full border border-line bg-white/95 shadow-sm transition hover:scale-105 ${isWishlisted ? 'text-red-500' : 'text-primary-700'}`}
        >
          <Heart className={`h-[18px] w-[18px] ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
        {onQuickView && (
          <button type="button" aria-label={`پیش‌نمایش ${product.name}`} onClick={() => onQuickView(product)} className="absolute right-2.5 top-12 grid h-9 w-9 place-items-center rounded-full border border-line bg-white/95 text-primary-700 shadow-sm transition hover:scale-105">
            <Eye className="h-[18px] w-[18px]" />
          </button>
        )}
        {product.discount ? <span className="absolute left-2.5 top-2.5 rounded-full bg-peach-500 px-2.5 py-1 text-[10px] font-bold text-white">{product.discount.toLocaleString('fa-IR')}٪ تخفیف</span> : null}
        {stock <= 0 && <span className="absolute bottom-2.5 right-2.5 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-bold text-white">ناموجود</span>}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        {product.colors && product.colors.length > 0 && (
          <div className="mb-2 flex gap-1.5" aria-label="رنگ‌های موجود">
            {product.colors.slice(0, 4).map((color, index) => {
              const hex = typeof color === 'string' ? color : color.hex_code
              const name = typeof color === 'string' ? color : color.name
              return <span key={`${name}-${index}`} title={name} className="h-4 w-4 rounded-full border border-line shadow-sm" style={{ backgroundColor: hex || '#e9ded2' }} />
            })}
          </div>
        )}
        <Link href={productHref} aria-label={`${product.name}، مشاهده محصول`}>
          <h3 className="line-clamp-2 min-h-11 text-sm font-bold leading-6 text-ink transition group-hover:text-primary-700">{product.name}</h3>
        </Link>
        {(product.brand || product.brand_name) && <p className="mt-1 text-[11px] text-ink-muted">{typeof product.brand === 'string' ? product.brand : product.brand?.name || product.brand_name}</p>}
        {rating === null || rating === undefined
          ? <p className="mt-2 text-[11px] text-ink-muted">هنوز امتیازی ندارد</p>
          : <RatingDisplay rating={rating} count={product.reviews_count} className="mt-2" />}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <PriceDisplay price={currentPrice} oldPrice={oldPrice} className="text-sm" />
          {canAddToCart ? (
            <button type="button" onClick={handleAddToCart} disabled={cartMutation.isPending} aria-label={`افزودن ${product.name} به سبد خرید`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-primary-300 text-primary-700 transition hover:bg-primary-600 hover:text-white disabled:opacity-40"><ShoppingBag className="h-4 w-4" /></button>
          ) : (
            <Link href={productHref} aria-label={`انتخاب گزینه‌های ${product.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-ink-muted transition hover:border-primary-400 hover:text-primary-700"><ShoppingBag className="h-4 w-4" /></Link>
          )}
        </div>
      </div>
    </article>
  )
}
