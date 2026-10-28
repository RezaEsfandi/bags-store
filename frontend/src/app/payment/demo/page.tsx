'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { paymentAPI } from '@/lib/api/endpoints'
import { formatPrice } from '@/lib/storefront'

function DemoGateway() {
  const authority = useSearchParams().get('authority') || ''
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const { data, isLoading, isError } = useQuery({
    queryKey: ['demo-payment', authority],
    queryFn: async () => (await paymentAPI.demoDetails(authority)).data,
    enabled: Boolean(authority), retry: false,
  })
  const confirm = async (outcome: 'approved' | 'failed' | 'cancelled') => {
    setPending(true)
    setError('')
    try {
      const response = await paymentAPI.demoConfirm(authority, outcome)
      const callback = new URL(response.data.callback_url, window.location.origin)
      if (callback.origin !== window.location.origin) throw new Error('Invalid return URL')
      window.location.assign(callback.href)
    } catch {
      setError('ثبت نتیجه انجام نشد؛ وضعیت سفارش را بررسی کنید.')
      setPending(false)
    }
  }
  return <section className="mx-auto my-12 max-w-xl rounded-store border border-line bg-white p-7 text-center shadow-card">
    <h1 className="text-2xl font-black text-ink">درگاه پرداخت نمایشی</h1>
    <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-7 text-amber-900">این صفحه فقط برای آزمون فروشگاه است. اطلاعات کارت وارد نکنید؛ هیچ مبلغی جابه‌جا نمی‌شود.</p>
    {isLoading ? <p className="mt-6">در حال دریافت سفارش…</p> : isError || !data ? <p role="alert" className="mt-6 text-red-700">پرداخت نمایشی در دسترس نیست. با حساب ثبت‌کنندهٔ سفارش وارد شوید.</p> : <>
      <p className="mt-6 font-bold">سفارش #{data.order_id} · {formatPrice(data.amount)}</p>
      {data.outcome === 'approved' ? <Link href={`/payment/verify?Authority=${encodeURIComponent(authority)}&Status=OK`} className="mt-6 inline-block rounded-xl bg-secondary-700 p-3 font-bold text-white">ادامه تأیید پرداخت</Link> : data.status === 'pending' ? <div className="mt-6 flex flex-col gap-3">
        <button disabled={pending} onClick={() => confirm('approved')} className="rounded-xl bg-secondary-700 p-3 font-bold text-white disabled:opacity-50">شبیه‌سازی پرداخت موفق</button>
        <button disabled={pending} onClick={() => confirm('failed')} className="rounded-xl border border-red-300 p-3 font-bold text-red-700 disabled:opacity-50">شبیه‌سازی پرداخت ناموفق</button>
        <button disabled={pending} onClick={() => confirm('cancelled')} className="rounded-xl border border-line p-3 font-bold text-ink-muted disabled:opacity-50">لغو و بازگشت</button>
      </div> : <p className="mt-5">این تلاش پرداخت قبلاً پردازش شده است.</p>}
    </>}
    {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
    <Link href="/orders" className="mt-6 inline-block font-bold text-primary-700">مشاهده سفارش‌ها</Link>
  </section>
}

export default function DemoPaymentPage() {
  return <Suspense fallback={<p className="p-10 text-center">در حال بارگذاری…</p>}><DemoGateway /></Suspense>
}
