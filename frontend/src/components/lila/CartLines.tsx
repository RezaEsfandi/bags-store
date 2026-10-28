'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLilaStore } from '@/store/lila-store'
import { formatPrice } from '@/lib/lila/catalog'
import { cartTotals } from '@/lib/lila/commerce'
import { isLocalMedia } from '@/lib/lila/api-catalog'
import { Quantity } from './PurchasePanel'
import { useStoreConfig } from './CatalogProvider'
export function CartLines({compact=false,onNavigate}:{compact?:boolean;onNavigate?:()=>void}){
 const {cart,products,update,syncing}=useLilaStore()
 const change=async(productId:string,colorId:string,quantity:number)=>{if(!await update(productId,colorId,quantity))toast.error(useLilaStore.getState().error||'تغییر سبد انجام نشد.')}
 return <div className={`cart-lines ${compact?'cart-lines-compact':''}`}>{cart.map(item=>{
  const product=products.find(p=>p.id===item.productId),color=product?.colors.find(c=>c.id===item.colorId)
  const name=product?.name||item.snapshot?.name||'محصول غیرفعال',image=product?.images[0]||item.snapshot?.image||'/placeholder-product.svg',price=color?.price??product?.price??item.snapshot?.price??0
  const unavailable=item.unavailable||!color||color.stock<item.quantity
  return <article className="cart-line" key={item.productId+'-'+item.colorId} data-testid="cart-item"><Link onClick={onNavigate} href={product?'/shop/'+product.slug:'/cart'} className="cart-line-image"><Image src={image} unoptimized={isLocalMedia(image)} alt={name} width={112} height={140}/></Link><div className="cart-line-info"><Link onClick={onNavigate} href={product?'/shop/'+product.slug:'/cart'} className="cart-line-name">{name}</Link><p className="cart-line-color"><span style={{background:color?.hex||'#ddd'}}/>{color?.name||item.snapshot?.color}{color?.size?' / '+color.size:''}</p><strong>{formatPrice(price*item.quantity)} <small>تومان</small></strong>{unavailable&&<p className="form-error">این گزینه یا تعداد فعلی موجود نیست؛ تعداد را اصلاح یا کالا را حذف کنید.</p>}{color&&<Quantity quantity={item.quantity} max={color.stock} disabled={syncing} onChange={n=>void change(item.productId,item.colorId,Math.min(n,color.stock))}/>}</div><button className="icon-button remove-item" disabled={syncing} aria-label={'حذف '+name} onClick={()=>void change(item.productId,item.colorId,0)}><Trash2 size={17}/></button></article>
 })}</div>
}
export function CartSummary({checkout=false}:{checkout?:boolean}){
 const {cart,products}=useLilaStore(),totals=cartTotals(cart,products),{data:config}=useStoreConfig()
 return <div className="cart-summary"><h2>خلاصهٔ سبدت</h2><dl><div><dt>مجموع ({totals.count.toLocaleString('fa-IR')} کالا)</dt><dd>{formatPrice(totals.subtotal)} تومان</dd></div>{totals.savings>0&&<div className="savings"><dt>سود تو از این خرید</dt><dd>{formatPrice(totals.savings)} تومان</dd></div>}<div><dt>هزینهٔ ارسال</dt><dd>پس از انتخاب روش ارسال</dd></div><div className="summary-total"><dt>جمع کالاها</dt><dd>{formatPrice(totals.subtotal)} <small>تومان</small></dd></div></dl>{!checkout&&<Link className="lila-button button-primary full-width" href="/checkout">ادامهٔ خرید</Link>}<p className="muted-copy">{config?.demo_mode?'محیط توسعه: سفارش در پایگاه داده ثبت می‌شود؛ پرداخت از درگاه آزمایشی است.':'قیمت، موجودی و مبلغ نهایی پیش از پرداخت در سرور بررسی می‌شوند.'}</p></div>
}
