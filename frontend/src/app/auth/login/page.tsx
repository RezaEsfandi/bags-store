'use client'

import { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import BrandLogo from '@/components/store/BrandLogo'
import { FormField, SubmitButton } from '@/components/store/FormPrimitives'
import { STORE_ASSETS } from '@/lib/storefront'
import { useAuth } from '@/hooks/useAuth'
import { toast } from 'react-hot-toast'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { sendOTP, verifyOTP, isLoading, developmentCode } = useAuth()
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile')
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timer, setTimer] = useState(120)
  const requestedRedirect = searchParams.get('redirect')
  const returnTo = requestedRedirect?.startsWith('/') && !requestedRedirect.startsWith('//') ? requestedRedirect : '/'

  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return
    const timeout = window.setTimeout(() => setTimer((value) => value - 1), 1000)
    return () => window.clearTimeout(timeout)
  }, [step, timer])

  const submitMobile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^09\d{9}$/.test(mobile)) { toast.error('شماره موبایل معتبر وارد کنید'); return }
    if (await sendOTP(mobile)) { setStep('otp'); setTimer(120) }
  }
  const submitOTP = async (event: React.FormEvent) => {
    event.preventDefault()
    if (otp.some((digit) => !digit)) { toast.error('کد تأیید را کامل وارد کنید'); return }
    if (await verifyOTP(mobile, otp.join(''))) router.replace(returnTo)
  }
  const setOtpDigit = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return
    setOtp((current) => current.map((digit, digitIndex) => digitIndex === index ? value : digit))
    if (value && index < 5) document.getElementById(`otp-${index + 1}`)?.focus()
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-12rem)] max-w-[1180px] items-stretch gap-0 px-4 py-8 md:grid-cols-2 lg:px-8">
      <div className="relative hidden min-h-[620px] overflow-hidden rounded-r-store border border-line md:block"><Image src={STORE_ASSETS.girls} alt="دختر کوچولو با لباس لطیف" fill priority sizes="50vw" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" /><p className="absolute inset-x-8 bottom-8 text-2xl font-black leading-10 text-white">انتخاب‌های دوست‌داشتنی شما، با ورود به حساب همیشه همراه‌تان می‌ماند.</p></div>
      <div className="flex flex-col justify-center rounded-store border border-line bg-white p-6 shadow-card md:rounded-r-none md:border-r-0 md:p-10">
        <BrandLogo className="mx-auto h-20 w-48" />
        <h1 className="mt-7 text-center text-3xl font-black text-ink">{step === 'mobile' ? 'ورود به دنیای کوچولو' : 'کد تأیید را وارد کنید'}</h1>
        <p className="mt-3 text-center text-sm leading-7 text-ink-muted">{step === 'mobile' ? 'برای خرید، پیگیری سفارش و نگهداری علاقه‌مندی‌ها وارد شوید.' : `کد شش‌رقمی برای ${mobile} ارسال شد.`}</p>

        {step === 'mobile' ? <form onSubmit={submitMobile} className="mt-7 space-y-5"><FormField label="شماره موبایل" type="tel" inputMode="numeric" dir="ltr" value={mobile} onChange={(event) => setMobile(event.target.value.replace(/\D/g, '').slice(0, 11))} placeholder="09123456789" autoComplete="tel" /><SubmitButton pending={isLoading} className="w-full">{isLoading ? 'در حال ارسال…' : 'دریافت کد تأیید'}</SubmitButton></form> : (
          <form onSubmit={submitOTP} className="mt-7">
            {developmentCode && <p data-testid="development-otp" role="status" className="mb-5 rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-900">محیط نمایشی؛ پیامک ارسال نمی‌شود. کد ورود تستی: <strong dir="ltr">{developmentCode}</strong></p>}
            <div className="flex justify-center gap-2" dir="ltr">{otp.map((digit, index) => <input key={index} id={`otp-${index}`} aria-label={`رقم ${index + 1} کد تأیید`} value={digit} onChange={(event) => setOtpDigit(index, event.target.value)} inputMode="numeric" maxLength={1} className="h-12 w-10 rounded-lg border-2 border-line text-center text-lg font-black outline-none focus:border-primary-500 sm:w-12" />)}</div>
            <div className="mt-5 text-center text-xs text-ink-muted">{timer > 0 ? `ارسال دوباره تا ${Math.floor(timer / 60).toLocaleString('fa-IR')}:${String(timer % 60).padStart(2, '0')}` : <button type="button" onClick={async () => { if (await sendOTP(mobile)) setTimer(120) }} className="font-bold text-primary-700">ارسال دوباره کد</button>}</div>
            <SubmitButton pending={isLoading} className="mt-6 w-full">{isLoading ? 'در حال بررسی…' : 'تأیید و ورود'}</SubmitButton>
            <button type="button" onClick={() => { setStep('mobile'); setOtp(['', '', '', '', '', '']) }} className="mt-4 w-full text-xs font-bold text-ink-muted">تغییر شماره موبایل</button>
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
