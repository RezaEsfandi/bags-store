'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { Check, Clock3, CircleAlert } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { paymentAPI } from '@/lib/api/endpoints'
import { paymentSucceeded } from '@/lib/lila/validation'
import { formatPrice } from '@/lib/lila/catalog'
import { useAuthStore } from '@/store/authStore'
import { useLilaStore } from '@/store/lila-store'
import { useHydrated } from '@/lib/use-hydrated'
import { Button } from '@/components/ui/button'
import '@/components/lila/lila-checkout.css'

type PaymentData = { success?: boolean; ref_id?: string | number; amount?: number | string; order_id?: number; message?: string; error?: string }

function PaymentVerifyContent() {
  const searchParams = useSearchParams()
  const authority = searchParams.get('Authority') || searchParams.get('authority') || ''
  const gatewayStatus = searchParams.get('Status')
  const { user, isAuthenticated } = useAuthStore()
  const refreshCart = useLilaStore(state => state.refreshCart)
  const hydrated = useHydrated()
  const result = useQuery<PaymentData>({
    queryKey: ['payment-verification', user?.id, authority],
    queryFn: async () => {
      const response = await paymentAPI.verify(authority)
      // Only the authenticated server verification can confirm payment, including a NOK callback.
      if (paymentSucceeded(response.data)) {
        try {
          const key = `lila-checkout-attempt:${user!.id}`
          const saved = JSON.parse(sessionStorage.getItem(key) || 'null')
          if (saved?.orderId === response.data.order_id) sessionStorage.removeItem(key)
        } catch { /* Payment remains confirmed if browser storage is unavailable. */ }
        void refreshCart().catch(() => undefined)
      }
      return response.data || {}
    },
    enabled: hydrated && isAuthenticated && Boolean(user) && Boolean(authority),
    retry: false, refetchOnWindowFocus: false, staleTime: Infinity,
  })
  const returnPath = `/payment/verify?${searchParams.toString()}`
  if (!hydrated) return <StateLayout><Clock3 className="payment-icon" /><h1>در حال آماده‌سازی نتیجه پرداخت…</h1></StateLayout>
  if (!isAuthenticated || !user) return <StateLayout><h1>برای بررسی پرداخت وارد شوید</h1><p>با حساب ثبت‌کننده سفارش وارد شوید تا نتیجه از فروشگاه دریافت شود.</p><Link className="lila-button button-primary" href={`/auth/login?redirect=${encodeURIComponent(returnPath)}`}>ورود و بررسی پرداخت</Link><Link href="/orders">پیگیری سفارش‌ها</Link></StateLayout>
  if (!authority) return <StateLayout><CircleAlert className="payment-icon" /><h1>شناسه پرداخت پیدا نشد</h1><p>نشانی بازگشت کامل نیست. وضعیت سفارش را از حساب خود بررسی کنید.</p><Link className="lila-button button-primary" href="/orders">پیگیری سفارش‌ها</Link></StateLayout>
  if (result.isPending || result.isFetching) return <StateLayout><Clock3 className="payment-icon" /><h1>در حال تأیید پرداخت…</h1><p>نتیجه پرداخت از سرویس فروشگاه دریافت می‌شود.</p></StateLayout>
  const data = result.data
  if (paymentSucceeded(data)) return <StateLayout><Check className="payment-icon" size={48} /><h1>پرداخت تأیید شد</h1><p>سفارش شما در حساب کاربری قابل پیگیری است.</p><dl className="checkout-order-totals">{data?.order_id && <div><dt>شماره سفارش</dt><dd>#{data.order_id}</dd></div>}{data?.ref_id !== undefined && <div><dt>شماره پیگیری پرداخت</dt><dd dir="ltr">{data.ref_id}</dd></div>}{data?.amount !== undefined && <div><dt>مبلغ پرداخت</dt><dd>{formatPrice(Number(data.amount))} تومان</dd></div>}</dl><div className="payment-links"><Link className="lila-button button-primary" href={data?.order_id ? `/orders/${data.order_id}` : '/orders'}>پیگیری سفارش</Link><Link className="lila-button button-outline" href="/shop">ادامه خرید</Link></div></StateLayout>
  return <StateLayout><CircleAlert className="payment-icon" size={44} /><h1>{gatewayStatus === 'NOK' ? 'بازگشت از درگاه بدون تأیید پرداخت' : 'پرداخت هنوز تأیید نشده است'}</h1><p>{gatewayStatus === 'NOK' ? 'درگاه نتیجه ناموفق یا انصراف را اعلام کرده است. ' : ''}تأیید پرداخت از فروشگاه دریافت نشد. وضعیت نهایی تراکنش و سفارش را بررسی کنید؛ برای پرداخت دوباره از همان سفارش ادامه دهید.</p><p className="muted-copy">در صورت کسر وجه، نتیجه را از بانک و فروشگاه پیگیری کنید.</p><div className="payment-links"><Button onClick={() => void result.refetch()}>بررسی دوباره پرداخت</Button><Link className="lila-button button-outline" href="/orders">پیگیری و ادامه پرداخت سفارش</Link><Link href={`/auth/login?redirect=${encodeURIComponent(returnPath)}`}>ورود دوباره</Link></div></StateLayout>
}

function StateLayout({ children }: { children: React.ReactNode }) {
  return <div className="container-lila page-container lila-payment-state"><section className="checkout-form" aria-live="polite">{children}</section></div>
}

export default function PaymentVerifyPage() {
  return <Suspense fallback={<StateLayout><p>در حال دریافت نتیجه پرداخت…</p></StateLayout>}><PaymentVerifyContent /></Suspense>
}
