import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
export default function NotFound() {
  return (
    <div className="container-lila empty-state not-found">
      <span className="error-number">۴۰۴</span>
      <h1>این مسیر به کیفت نمی‌رسه!</h1>
      <p>شاید آدرس عوض شده؛ بیا یه انتخاب قشنگ دیگه پیدا کنیم.</p>
      <Link href="/shop" className="lila-button button-primary">
        بریم فروشگاه
        <ArrowLeft size={17} />
      </Link>
    </div>
  )
}
