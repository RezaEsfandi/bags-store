'use client'

import { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Brand } from '@/components/lila/Brand'
import { FormField, SubmitButton } from '@/components/store/FormPrimitives'
import { useAuth } from '@/hooks/useAuth'
import { normalizeAuthDigits, safeInternalRedirect } from '@/lib/api/auth'
import { toast } from 'react-hot-toast'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { sendOTP, verifyOTP, isLoading, developmentCode, error, retryAt, isAuthenticated } = useAuth()
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile')
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [now, setNow] = useState(0)
  const returnTo = safeInternalRedirect(searchParams.get('redirect'))
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000))

  useEffect(() => {
    setNow(Date.now())
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])
  useEffect(() => { if (isAuthenticated) router.replace(returnTo) }, [isAuthenticated, returnTo, router])

  const submitMobile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^09\d{9}$/.test(mobile)) { toast.error('شماره موبایل معتبر وارد کنید'); return }
    if (await sendOTP(mobile)) { setStep('otp'); setOtp(''); setNow(Date.now()) }
  }
  const submitOTP = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(otp)) { toast.error('کد شش‌رقمی را کامل وارد کنید'); return }
    if (await verifyOTP(mobile, otp)) router.replace(returnTo)
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-12rem)] max-w-[1180px] items-stretch gap-0 px-4 py-8 md:grid-cols-2 lg:px-8">
      <div className="relative hidden min-h-[620px] overflow-hidden rounded-r-store border border-line md:block"><Image src="/images/lila/lilac.webp" alt="کیف دوشی یاسی لیلا" fill priority sizes="50vw" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" /><p className="absolute inset-x-8 bottom-8 text-2xl font-black leading-10 text-white">کیف‌های محبوبت و سفارش‌هایت، همیشه در حساب لیلا همراهت هستند.</p></div>
      <div className="flex flex-col justify-center rounded-store border border-line bg-white p-6 shadow-card md:rounded-r-none md:border-r-0 md:p-10">
        <div className="mx-auto"><Brand /></div>
        <h1 className="mt-7 text-center text-3xl font-black text-ink">{step === 'mobile' ? 'ورود به دنیای لیلا' : 'کد تأیید را وارد کنید'}</h1>
        <p className="mt-3 text-center text-sm leading-7 text-ink-muted">{step === 'mobile' ? 'برای خرید، پیگیری سفارش و نگهداری علاقه‌مندی‌ها وارد شوید.' : <>کد شش‌رقمی برای <bdi>{mobile}</bdi> ارسال شد.</>}</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm leading-7 text-red-700">{error}</p>}
        {step === 'mobile' ? <form onSubmit={submitMobile} className="mt-7 space-y-5"><FormField label="شماره موبایل" name="mobile" type="tel" inputMode="numeric" dir="ltr" required value={mobile} onChange={(event) => setMobile(normalizeAuthDigits(event.target.value).replace(/\D/g, '').slice(0, 11))} placeholder="09123456789" autoComplete="tel-national" /><SubmitButton pending={isLoading} disabled={remaining > 0} className="w-full">{isLoading ? 'در حال ارسال…' : remaining > 0 ? `ارسال دوباره پس از ${remaining.toLocaleString('fa-IR')} ثانیه` : 'دریافت کد تأیید'}</SubmitButton></form> : (
          <form onSubmit={submitOTP} className="mt-7">
            {developmentCode && <p data-testid="development-otp" role="status" className="mb-5 rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-900">محیط توسعه؛ پیامک ارسال نمی‌شود. کد ورود آزمایشی: <strong dir="ltr">{developmentCode}</strong></p>}
            <FormField label="کد تأیید شش‌رقمی" name="otp" type="text" inputMode="numeric" dir="ltr" autoComplete="one-time-code" autoFocus required value={otp} onChange={(event) => setOtp(normalizeAuthDigits(event.target.value).replace(/\D/g, '').slice(0, 6))} placeholder="------" className="text-center text-2xl tracking-[0.45em]" />
            <div className="mt-5 text-center text-xs text-ink-muted">{remaining > 0 ? `ارسال دوباره تا ${Math.floor(remaining / 60).toLocaleString('fa-IR')}:${String(remaining % 60).padStart(2, '0').replace(/\d/g, digit => Number(digit).toLocaleString('fa-IR'))}` : <button type="button" disabled={isLoading} onClick={async () => { if (await sendOTP(mobile)) { setOtp(''); setNow(Date.now()) } }} className="font-bold text-primary-700 disabled:opacity-50">ارسال دوباره کد</button>}</div>
            <SubmitButton pending={isLoading} className="mt-6 w-full">{isLoading ? 'در حال بررسی…' : 'تأیید و ورود'}</SubmitButton>
            <button type="button" disabled={isLoading} onClick={() => { setStep('mobile'); setOtp('') }} className="mt-4 w-full text-xs font-bold text-ink-muted">تغییر شماره موبایل</button>
          </form>
        )}
        <div className="mt-7 flex items-center justify-center gap-2 rounded-xl bg-cream-100 p-3 text-[11px] text-ink-muted"><ShieldCheck className="h-4 w-4 text-secondary-600" />ورود امن و بدون نیاز به رمز عبور</div>
        <Link href="/" className="mt-5 inline-flex items-center justify-center gap-2 text-xs font-bold text-primary-700">بازگشت به فروشگاه <ArrowLeft className="h-4 w-4" /></Link>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return <Suspense fallback={<div className="mx-auto my-12 h-[620px] max-w-[1180px] animate-pulse rounded-store bg-cream-100" />}><LoginContent /></Suspense>
}
