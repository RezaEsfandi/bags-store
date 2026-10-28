'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import apiClient, { paymentAPI } from '@/lib/api/endpoints'
import { formatPrice } from '@/lib/lila/catalog'
import { useAuthStore } from '@/store/authStore'
import { useHydrated } from '@/lib/use-hydrated'
import { Button } from '@/components/ui/button'
import '@/components/lila/lila-checkout.css'

function DemoGateway() {
  const authority = useSearchParams().get('authority') || ''
  const hydrated = useHydrated()
  const { user, isAuthenticated } = useAuthStore()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const config = useQuery({ queryKey: ['store-config'], queryFn: async () => (await apiClient.get('/auth/store-config/')).data, retry: false })
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['demo-payment', user?.id, authority],
    queryFn: async () => (await paymentAPI.demoDetails(authority)).data,
    enabled: hydrated && isAuthenticated && Boolean(user) && Boolean(authority) && config.data?.demo_mode === true, retry: false,
  })
  const confirm = async (outcome: 'approved' | 'failed' | 'cancelled') => {
    setPending(true); setError('')
    try {
      const response = await paymentAPI.demoConfirm(authority, outcome)
      const callback = new URL(response.data.callback_url, window.location.origin)
      if (callback.origin !== window.location.origin || callback.pathname !== '/payment/verify' || callback.username || callback.password) throw new Error('Invalid return URL')
      window.location.assign(callback.href)
    } catch {
      setError('ثبت نتیجه انجام نشد؛ وضعیت پرداخت را دوباره دریافت کنید یا سفارش را بررسی کنید.')
      setPending(false)
      void refetch()
    }
  }
  const returnPath = `/payment/demo?authority=${encodeURIComponent(authority)}`
  const login = <Link className="lila-button button-primary" href={`/auth/login?redirect=${encodeURIComponent(returnPath)}`}>ورود و ادامه پرداخت</Link>
  return <section className="container-lila page-container lila-payment-state"><div className="checkout-form">
    {!hydrated || config.isPending ? <p>در حال دریافت اطلاعات پرداخت…</p> : config.data?.demo_mode !== true ? <><h1>این درگاه در دسترس نیست</h1><p>وضعیت سفارش را در حساب کاربری بررسی کنید.</p></> : <>
      <h1>درگاه پرداخت آزمایشی</h1><p className="demo-notice">این صفحه فقط برای آزمون فروشگاه است. اطلاعات کارت وارد نکنید؛ مبلغی در این درگاه آزمایشی جابه‌جا نمی‌شود.</p>
      {!isAuthenticated || !user ? login : !authority ? <p role="alert">شناسه پرداخت موجود نیست.</p> : isPending ? <p>در حال دریافت سفارش…</p> : isError || !data ? <><p role="alert">دریافت پرداخت انجام نشد. با حساب ثبت‌کننده سفارش وارد شوید.</p><Button onClick={() => void refetch()}>تلاش دوباره</Button>{login}</> : <>
        <p>سفارش #{data.order_id} · {formatPrice(Number(data.amount))} تومان</p>
        {data.outcome === 'approved' || data.status === 'success' ? <Link className="lila-button button-primary" href={`/payment/verify?Authority=${encodeURIComponent(authority)}&Status=OK`}>ادامه تأیید پرداخت</Link> : data.status === 'pending' && !data.outcome ? <>
          <Button disabled={pending} onClick={() => void confirm('approved')}>شبیه‌سازی پرداخت موفق</Button><Button disabled={pending} variant="outline" onClick={() => void confirm('failed')}>شبیه‌سازی پرداخت ناموفق</Button><Button disabled={pending} variant="outline" onClick={() => void confirm('cancelled')}>انصراف و بازگشت</Button>
        </> : <><p>این تلاش پرداخت قبلاً پردازش شده است.</p><Link href={`/payment/verify?Authority=${encodeURIComponent(authority)}&Status=NOK`}>مشاهده نتیجه و پیگیری سفارش</Link></>}
        <Link className="checkout-text-link" href={`/orders/${data.order_id}`}>پیگیری و ادامه پرداخت سفارش</Link>
      </>}
    </>}
    {error && <p role="alert" className="form-error">{error}</p>}<Link className="checkout-text-link" href="/orders">سفارش‌های من</Link>
  </div></section>
}
export default function DemoPaymentPage() {
  return <Suspense fallback={<p className="container-lila page-container">در حال بارگذاری…</p>}><DemoGateway /></Suspense>
}
