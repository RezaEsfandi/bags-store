import type { ReactNode } from 'react'
import Image from 'next/image'
import type { CartItem } from '@/store/cartStore'
import { formatPrice, resolveMediaUrl } from '@/lib/storefront'

export default function OrderSummary({
  items,
  subtotal,
  shipping,
  discount,
  total,
  title = 'خلاصه سفارش',
  shippingLabel,
  action,
}: {
  items: CartItem[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  title?: string
  shippingLabel?: string
  action?: ReactNode
}) {
  return (
    <aside data-testid="order-summary" className="rounded-store border border-line bg-white p-5 shadow-card md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-black text-ink">{title}</h2>
        <span className="text-xs text-ink-muted">{items.reduce((sum, item) => sum + item.quantity, 0).toLocaleString('fa-IR')} کالا</span>
      </div>

      {items.length > 0 && (
        <div className="mt-5 max-h-64 space-y-3 overflow-y-auto border-b border-line pb-5">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-cream-100"><Image src={resolveMediaUrl(item.image)} alt="" fill sizes="48px" className="object-cover" /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{item.productName}</p><p className="mt-1 text-[10px] text-ink-muted">{[item.size, item.color].filter(Boolean).join('، ')} · {item.quantity.toLocaleString('fa-IR')} عدد</p></div>
              <span className="shrink-0 text-[11px] font-bold text-ink">{formatPrice(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>
      )}

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between gap-4 text-ink-muted"><dt>جمع کالاها</dt><dd className="font-bold text-ink">{formatPrice(subtotal)}</dd></div>
        <div className="flex justify-between gap-4 text-ink-muted"><dt>هزینه ارسال</dt><dd data-testid="shipping-cost" className="font-bold text-ink">{shippingLabel || (shipping === 0 ? 'رایگان' : formatPrice(shipping))}</dd></div>
        {discount > 0 && <div className="flex justify-between gap-4 text-secondary-700"><dt>تخفیف</dt><dd className="font-bold">- {formatPrice(discount)}</dd></div>}
        <div className="flex items-center justify-between gap-4 border-t border-line pt-4"><dt className="font-black text-ink">مبلغ قابل پرداخت</dt><dd data-testid="payable-total" className="text-lg font-black text-primary-700">{formatPrice(total)}</dd></div>
      </dl>

      {action && <div className="mt-5">{action}</div>}
    </aside>
  )
}
