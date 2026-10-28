'use client'
import Link from 'next/link'
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  RotateCcw,
  Check,
} from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useLilaStore } from '@/store/lila-store'
import { formatPrice } from '@/lib/lila/catalog'
import { useCatalog } from './CatalogProvider'
import type { Product } from '@/lib/lila/types'
import { Button } from '@/components/ui/button'

export function Quantity({
  quantity,
  max,
  onChange,
  disabled=false,
}: {
  quantity: number
  max: number
  onChange: (n: number) => void
  disabled?:boolean
}) {
  return (
    <div className="quantity-control">
      <button
        type="button"
        aria-label="کاهش تعداد"
        disabled={disabled||quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <Minus size={15} />
      </button>
      <span data-testid="cart-quantity" aria-live="polite">
        {quantity.toLocaleString('fa-IR')}
      </span>
      <button
        type="button"
        aria-label="افزایش تعداد"
        disabled={disabled||quantity >= max}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  )
}
export function PurchasePanel({
  product:initialProduct,
  compact = false,
}: {
  product: Product
  compact?: boolean
}) {
  const product=useLilaStore(s=>s.products.find(p=>p.id===initialProduct.id))||initialProduct
  const {categories}=useCatalog()
  const [pending,setPending]=useState(false)
  const [colorId, setColorId] = useState(
      product.colors.find((c) => c.stock > 0)?.id || product.colors[0]?.id||'',
    ),
    [quantity, setQuantity] = useState(1)
  const { wishlist, toggleWish, add, setCartOpen, setQuickView } =
    useLilaStore()
  const color = product.colors.find((c) => c.id === colorId)||{id:'',name:'گزینه‌ای موجود نیست',hex:'#ddd',stock:0,price:product.price,originalPrice:product.originalPrice,size:undefined},
    wished = wishlist.includes(product.id)
  const price=color.price??product.price,originalPrice=color.originalPrice
  const purchase = async () => {
    if (!color.stock) return
    setPending(true)
    const added=await add(product,colorId,quantity)
    setPending(false)
    if(!added){toast.error(useLilaStore.getState().error||'افزودن به سبد انجام نشد.');return}
    setQuickView(null)
    setCartOpen(true)
    toast.success('یه انتخاب قشنگ به سبدت اضافه شد')
  }
  return (
    <div className={`purchase-panel ${compact ? 'purchase-compact' : ''}`}>
      <Link href={`/category/${product.category}`} className="eyebrow">
        {categories.find((c) => c.id === product.category)?.name} / کالکشن لیلا
      </Link>
      <div className="product-detail-title">
        <h1>{product.name}</h1>
        <button
          type="button"
          className={`icon-button ${wished ? 'is-wished' : ''}`}
          onClick={async () => {if(!await toggleWish(product.id))toast.error(useLilaStore.getState().error||'ذخیرهٔ علاقه‌مندی انجام نشد.')}}
          aria-pressed={wished}
          aria-label={
            wished ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'
          }
        >
          <Heart size={23} fill={wished ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="detail-price">
        {formatPrice(price)} <small>تومان</small>
        {originalPrice && (
          <del>{formatPrice(originalPrice)}</del>
        )}
        {originalPrice && (
          <span className="discount-pill">
            {Math.round(
              (1 - price / originalPrice) * 100,
            ).toLocaleString('fa-IR')}
            ٪ تخفیف
          </span>
        )}
      </div>
      <p className="detail-description">{product.description}</p>
      <fieldset className="variant-picker">
        <legend>
          گزینهٔ انتخابی: <strong>{color.name}{color.size?' / '+color.size:''}</strong>
        </legend>
        <div>
          {product.colors.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`variant-swatch ${c.id === colorId ? 'selected' : ''} ${!c.stock ? 'unavailable' : ''}`}
              style={{ '--swatch': c.hex } as React.CSSProperties}
              aria-label={`${c.name}${c.size?' / '+c.size:''}${!c.stock ? '، ناموجود' : ''}`}
              aria-pressed={c.id === colorId}
              onClick={() => {
                setColorId(c.id)
                setQuantity(1)
              }}
              title={`${c.name}${c.size?' / '+c.size:''}`}
            >
              {c.id === colorId && (
                <Check
                  size={17}
                  color={c.id === 'cream' ? '#674A78' : 'white'}
                />
              )}
            </button>
          ))}
        </div>
      </fieldset>
      <p
        className={`stock-status ${!color.stock ? 'out-of-stock' : ''}`}
        role="status"
      >
        <span />
        {color.stock ? 'موجود و آمادهٔ انتخاب' : 'این رنگ فعلاً موجود نیست'}
      </p>
      <div className="purchase-actions">
        <Quantity
          quantity={quantity}
          max={color.stock}
          onChange={setQuantity}
          disabled={pending}
        />
        <Button type="button" disabled={pending||!color.stock} onClick={purchase}>
          <ShoppingBag size={18} />
          افزودن به سبد خرید
        </Button>
      </div>
      <p className="photo-disclaimer">
        تصویر محصول ممکن است رنگ انتخابی را نشان ندهد؛ مشخصات گزینهٔ انتخابی را بررسی کنید.
      </p>
      {!compact && (
        <>
          <div className="product-specs">
            <h2>جزئیاتی که دوست داری بدونی</h2>
            <dl>
              {Object.entries(product.specifications||{}).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            </dl>
          </div>
          <div className="detail-policies">
            <Link href="/about#delivery">
              <Truck size={20} />
              <span>راهنمای ارسال و تحویل</span>
            </Link>
            <Link href="/about#delivery">
              <RotateCcw size={19} />
              <span>شرایط بازگشت کالا</span>
            </Link>
          </div>
          <div className="mobile-purchase-bar">
            <div>
              <strong>{formatPrice(price)}</strong>
              <small> تومان</small>
            </div>
            <Button disabled={pending||!color.stock} onClick={purchase}>
              {color.stock ? 'افزودن به سبد' : 'رنگ ناموجود'}
              <ShoppingBag size={17} />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
