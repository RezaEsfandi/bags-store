'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Check, Clock3, PackageCheck, X } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import CheckoutProgress from '@/components/store/CheckoutProgress'
import { paymentAPI } from '@/lib/api/endpoints'
import { formatPrice, STORE_ASSETS } from '@/lib/storefront'
import { useCartStore } from '@/store/cartStore'

type PaymentData = { ref_id?: string | number; amount?: number | string; order_id?: number; message?: string; error?: string }

function PaymentVerifyContent() {
  const searchParams = useSearchParams()
  const clearCart = useCartStore((state) => state.clearCart)
  const started = useRef(false)
  const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying')
  const [data, setData] = useState<PaymentData>({})

  useEffect(() => {
    if (started.current) return
    started.current = true
    const authority = searchParams.get('Authority')
    const gatewayStatus = searchParams.get('Status')

    if (!authority) {
      setData({ message: 'شناسه پرداخت در نشانی بازگشت وجود ندارد.' })
      setStatus('failed')
      return
    }
    if (gatewayStatus === 'NOK') {
      setData({ message: 'پرداخت پیش از تأیید لغو شد؛ مبلغی از حساب شما کسر نشده است.' })
      setStatus('failed')
      return
    }

    paymentAPI.verify(authority)
      .then((response) => {
        setData(response.data || {})
        clearCart()
        setStatus('success')
      })
      .catch((error) => {
        setData(error.response?.data || { message: 'تأیید پرداخت انجام نشد. لطفاً وضعیت سفارش را بررسی کنید.' })
        setStatus('failed')
      })
  }, [clearCart, searchParams])

  if (status === 'verifying') {
    return <StateLayout><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary-50 text-primary-700"><Clock3 className="h-9 w-9 animate-pulse" /></div><h1 className="mt-6 text-3xl font-black text-ink">در حال تأیید پرداخت…</h1><p className="mt-3 text-sm leading-7 text-ink-muted">لطفاً این صفحه را نبندید؛ نتیجه از درگاه بانکی دریافت می‌شود.</p></StateLayout>
  }

  if (status === 'success') {
    return (
      <div className="pb-12">
        <section className="relative isolate mx-auto mt-5 min-h-72 max-w-[1380px] overflow-hidden rounded-store border border-line bg-cream-100 px-5 shadow-card md:min-h-96 md:px-12">
          <Image src={STORE_ASSETS.success} alt="کودک خوشحال پس از ثبت سفارش" fill priority sizes="(min-width: 1380px) 1320px, 100vw" className="-z-20 object-cover object-left" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#fff9f0]/95 via-[#fff9f0]/75 to-transparent" />
          <div className="flex min-h-72 max-w-2xl flex-col justify-center py-10 md:min-h-96"><span className="grid h-16 w-16 place-items-center rounded-full border-4 border-primary-500 bg-white text-primary-700 shadow-card"><Check className="h-8 w-8" /></span><h1 className="mt-5 text-3xl font-black leading-tight text-ink md:text-5xl">سفارش شما با موفقیت ثبت شد!</h1><p className="mt-3 text-sm leading-7 text-ink-soft md:text-base">از اعتماد شما ممنونیم. سفارش آماده‌سازی می‌شود و وضعیت آن از حساب کاربری قابل پیگیری است.</p></div>
        </section>
        <div className="mx-auto mt-6 max-w-[1180px] px-4 lg:px-8"><CheckoutProgress current={4} /><div className="mt-6 rounded-store border border-line bg-white p-6 shadow-card"><h2 className="flex items-center gap-2 text-xl font-black text-ink"><PackageCheck className="h-5 w-5" />جزئیات پرداخت</h2><dl className="mt-5 grid gap-3 sm:grid-cols-3">{data.ref_id !== undefined && <Detail label="شماره پیگیری" value={String(data.ref_id)} ltr />}{data.amount !== undefined && <Detail label="مبلغ پرداختی" value={formatPrice(data.amount)} />}{data.order_id !== undefined && <Detail label="شماره سفارش" value={`#${data.order_id}`} ltr />}</dl><div className="mt-6 flex flex-wrap gap-3">{data.order_id !== undefined && <Link href={`/orders/${data.order_id}`} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">مشاهده جزئیات سفارش</Link>}<Link href="/products" className="rounded-xl border border-primary-400 px-5 py-3 text-sm font-bold text-primary-700">ادامه خرید</Link></div></div></div>
      </div>
    )
  }

  return <StateLayout><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-red-50 text-red-600"><X className="h-9 w-9" /></div><h1 className="mt-6 text-3xl font-black text-ink">پرداخت انجام نشد</h1><p className="mx-auto mt-3 max-w-lg text-sm leading-8 text-ink-muted">{data.message || data.error || 'تأیید پرداخت با خطا روبه‌رو شد. سبد خرید شما حفظ شده است.'}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/cart" className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">بازگشت به سبد خرید</Link><Link href="/orders" className="rounded-xl border border-primary-400 px-5 py-3 text-sm font-bold text-primary-700">بررسی سفارش‌ها</Link></div></StateLayout>
}

function Detail({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return <div className="rounded-xl border border-line bg-cream-50 p-4"><dt className="text-xs text-ink-muted">{label}</dt><dd className="mt-2 font-black text-ink" dir={ltr ? 'ltr' : undefined}>{value}</dd></div>
}

function StateLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl px-4 py-20 text-center"><div className="rounded-store border border-line bg-white p-8 shadow-card md:p-12">{children}</div></div>
}

export default function PaymentVerifyPage() {
  return <Suspense fallback={<StateLayout><p className="text-ink-muted">در حال آماده‌سازی نتیجه پرداخت…</p></StateLayout>}><PaymentVerifyContent /></Suspense>
}
