'use client'
import Link from 'next/link'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container-lila empty-state">
      <span className="empty-icon">!</span>
      <h1>یه چیزی درست پیش نرفت</h1>
      <p>دوباره امتحان کن؛ انتخاب‌های قشنگت منتظرن.</p>
      <button className="lila-button button-primary" onClick={reset}>
        دوباره امتحان کن
      </button>
      <Link href="/shop" className="lila-button button-ghost">
        برگشت به فروشگاه
      </Link>
    </div>
  )
}
