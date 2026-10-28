'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, Plus, Eye, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatPrice } from '@/lib/lila/catalog'
import type { Product } from '@/lib/lila/types'
import { useLilaStore } from '@/store/lila-store'
import { isLocalMedia } from '@/lib/lila/api-catalog'

export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  const wishlist = useLilaStore((s) => s.wishlist),
    toggleWish = useLilaStore((s) => s.toggleWish),
    setQuickView = useLilaStore((s) => s.setQuickView)
  const wished = wishlist.includes(product.id),
    available = product.colors.some((c) => c.stock > 0)
  return (
    <article className="product-card group" data-testid="product-card">
      <div className="product-visual">
        <Link
          href={`/shop/${product.slug}`}
          prefetch={false}
          aria-label={product.name}
          className="product-image-link"
        >
          <Image
            src={product.images[0]}
            unoptimized={isLocalMedia(product.images[0])}
            alt={product.name}
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : undefined}
            fill
            sizes="(max-width: 639px) 48vw, (max-width: 1023px) 30vw, 210px"
            className="product-image"
          />
        </Link>
        <button
          type="button"
          className={`wish-button ${wished ? 'is-wished' : ''}`}
          aria-label={
            wished ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'
          }
          aria-pressed={wished}
          onClick={async () => {
            if(await toggleWish(product.id))toast(wished ? 'از لیست دلخواهت حذف شد' : 'به لیست دلخواهت اضافه شد')
            else toast.error(useLilaStore.getState().error||'ذخیرهٔ علاقه‌مندی انجام نشد.')
          }}
        >
          <Heart size={19} fill={wished ? 'currentColor' : 'none'} />
        </button>
        {!available ? (
          <span className="product-badge badge-neutral">ناموجود</span>
        ) : product.originalPrice ? (
          <span className="product-badge badge-sale">حراج</span>
        ) : product.isNew ? (
          <span className="product-badge">جدید</span>
        ) : null}
        <div className="card-actions">
          <button
            type="button"
            onClick={() => setQuickView(product.slug)}
            aria-label={`مشاهده سریع ${product.name}`}
          >
            <Eye size={16} />
            <span>نگاه نزدیک</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickView(product.slug)}
            disabled={!available}
            aria-label={`انتخاب رنگ و خرید ${product.name}`}
          >
            <Plus size={19} />
          </button>
        </div>
      </div>
      <div className="product-info">
        <Link href={`/shop/${product.slug}`} prefetch={false} className="product-title">
          {product.name}
        </Link>
        <div className="card-swatches" aria-label="رنگ‌های قابل انتخاب">
          {product.colors.map((c) => (
            <span
              key={c.id}
              style={{ backgroundColor: c.hex }}
              title={`${c.name}${c.stock ? '' : ' (ناموجود)'}`}
              className={!c.stock ? 'swatch-unavailable' : ''}
            />
          ))}
        </div>
        <div
          className={`price-line ${product.originalPrice ? 'price-sale' : ''}`}
        >
          {product.originalPrice && (
            <del>{formatPrice(product.originalPrice)}</del>
          )}
          <span>
            {formatPrice(product.price)} <small>تومان</small>
          </span>
        </div>
      </div>
    </article>
  )
}
export function ProductGrid({
  products,
  className = '',
  priorityCount = 0,
}: {
  products: Product[]
  className?: string
  priorityCount?: number
}) {
  return (
    <div className={`product-grid ${className}`}>
      {products.map((p, index) => (
        <ProductCard key={p.id} product={p} eager={index < priorityCount} />
      ))}
    </div>
  )
}
export function EmptyState({
  title,
  description,
  icon = '♡',
}: {
  title: string
  description: string
  icon?: string
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      <Link href="/shop" className="lila-button button-primary">
        بریم کیف‌ها رو ببینیم <ArrowLeft size={17} />
      </Link>
    </div>
  )
}
