'use client'

import { FormEvent, useEffect, useState } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { publicSiteAPI } from '@/lib/api/endpoints'

export default function NewsletterSection({ variant = 'section' }: { variant?: 'section' | 'footer' }) {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => setIsReady(true), [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const normalized = String(formData.get('email') || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      toast.error('لطفاً یک ایمیل معتبر وارد کنید')
      return
    }

    setIsLoading(true)
    try {
      await publicSiteAPI.subscribeNewsletter(normalized)
      setIsSubscribed(true)
      setEmail('')
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { email?: string[] } } }).response?.data?.email?.[0]
      toast.error(message || 'ثبت ایمیل انجام نشد؛ دوباره تلاش کنید')
    } finally {
      setIsLoading(false)
    }
  }

  if (isSubscribed) {
    return (
      <div className={`flex items-center gap-2 rounded-xl border border-secondary-300 bg-secondary-50 text-secondary-800 ${variant === 'footer' ? 'p-3 text-xs' : 'mx-auto max-w-lg p-5 text-sm'}`} role="status">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        <span className="font-bold">عضویت شما با موفقیت انجام شد</span>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={variant === 'section' ? 'mx-auto flex max-w-xl flex-col gap-3 sm:flex-row' : 'flex gap-2'}>
      <label htmlFor={`newsletter-email-${variant}`} className="sr-only">ایمیل خبرنامه</label>
      <input
        id={`newsletter-email-${variant}`}
        name="email"
        type="email"
        inputMode="email"
        dir="ltr"
        autoComplete="email"
        disabled={!isReady || isLoading}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="ایمیل شما..."
        className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-3 text-left text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10"
      />
      <button
        type="submit"
        disabled={isLoading || !isReady}
        aria-label="عضویت در خبرنامه"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-500 disabled:cursor-wait disabled:opacity-60"
      >
        {isLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Send className="h-4 w-4" />}
        <span className={variant === 'footer' ? 'sr-only sm:not-sr-only' : ''}>{isLoading ? 'در حال ثبت' : 'عضویت'}</span>
      </button>
    </form>
  )
}
