import Image from 'next/image'
import Link from 'next/link'
import { isLocalMedia, mediaUrl } from '@/lib/lila/api-catalog'
import { formatPrice } from '@/lib/lila/catalog'
import type { CartItem, Product } from '@/lib/lila/types'

export type CheckoutOrderItem = {
  id: number
  product_name: string
  product_image?: string | null
  color_name?: string
  size_name?: string
  price: string | number
  quantity: number
}

type Item = { key: string; name: string; image: string; color?: string; size?: string; price: number | undefined; quantity: number }
type Props = { cart: CartItem[]; products: Product[]; items?: never } | { items: CheckoutOrderItem[]; cart?: never; products?: never }

export function CheckoutItems(props: Props) {
  const items: Item[] = props.items !== undefined ? props.items.map(item => ({
    key: String(item.id), name: item.product_name, image: mediaUrl(item.product_image),
    color: item.color_name, size: item.size_name, price: Number(item.price), quantity: item.quantity,
  })) : props.cart.map(item => {
    const product = props.products.find(product => product.id === item.productId)
    const color = product?.colors.find(color => color.id === item.colorId)
    return {
      key: `${item.productId}-${item.colorId}`, name: product?.name || item.snapshot?.name || 'محصول غیرفعال',
      image: mediaUrl(product?.images[0] || item.snapshot?.image), color: color?.name || item.snapshot?.color,
      size: color?.size, price: color?.price ?? product?.price ?? item.snapshot?.price, quantity: item.quantity,
    }
  })

  return <section className="checkout-items" aria-label="کالاهای سفارش">
    <div className="checkout-items-heading"><h2>کالاهای سفارش</h2>{props.items === undefined && <Link href="/cart">ویرایش سبد خرید</Link>}</div>
    <ul className="checkout-items-list">{items.map(item => <li className="checkout-item" key={item.key} data-testid="checkout-item">
      <Image className="checkout-item-image" src={item.image} unoptimized={isLocalMedia(item.image)} alt={item.name} width={80} height={96} />
      <div className="checkout-item-info">
        <h3>{item.name}</h3>
        {(item.color || item.size) && <p className="checkout-item-variant">{[item.color && `رنگ: ${item.color}`, item.size && `اندازه: ${item.size}`].filter(Boolean).join(' · ')}</p>}
        <dl className="checkout-item-prices">
          <div><dt>تعداد</dt><dd>{item.quantity.toLocaleString('fa-IR')}</dd></div>
          <div><dt>قیمت واحد</dt><dd>{item.price !== undefined && Number.isFinite(item.price) ? `${formatPrice(item.price)} تومان` : 'در حال بررسی'}</dd></div>
          <div><dt>جمع کالا</dt><dd>{item.price !== undefined && Number.isFinite(item.price) ? `${formatPrice(item.price * item.quantity)} تومان` : 'در حال بررسی'}</dd></div>
        </dl>
      </div>
    </li>)}</ul>
  </section>
}
