import { z } from 'zod'

export const normalizeCheckoutDigits = (value: string) => value
  .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim()

export const checkoutSchema = z.object({
  name: z.string().trim().min(3, 'نام کامل گیرنده را بنویسید.').max(100, 'نام باید کمتر از ۱۰۰ حرف باشد.'),
  phone: z.string().transform(normalizeCheckoutDigits).pipe(z.string().regex(/^09\d{9}$/, 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.')),
  province: z.string().trim().min(2, 'نام استان را وارد کنید.').max(100),
  city: z.string().trim().min(2, 'نام شهر را وارد کنید.').max(100),
  address: z.string().trim().min(12, 'نشانی را کامل‌تر بنویسید.').max(500, 'نشانی باید کمتر از ۵۰۰ حرف باشد.'),
  postal: z.string().transform(normalizeCheckoutDigits).pipe(z.string().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد.')),
  notes: z.string().trim().max(1000, 'توضیحات باید کمتر از ۱۰۰۰ حرف باشد.').default(''),
  consent: z.boolean().refine(Boolean, 'اطلاعات و مبلغ سفارش را تأیید کنید.'),
})
export type CheckoutFields = z.input<typeof checkoutSchema>

export const checkoutAttemptSchema = z.object({
  key: z.uuid(),
  payload: z.object({
    address_id: z.number().int().positive(),
    shipping_method_id: z.number().int().positive(),
    notes: z.string().max(1000),
    coupon_code: z.string().max(50),
  }),
  orderId: z.number().int().positive().optional(),
})
export type CheckoutAttempt = z.infer<typeof checkoutAttemptSchema>

export function safePaymentUrl(value: unknown, origin: string, demoMode: boolean | undefined): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value, origin)
    if (url.username || url.password || url.hash) return null
    if (demoMode === true && url.origin === origin && url.pathname === '/payment/demo' && url.searchParams.get('authority')) return url.href
    if (demoMode === false && url.protocol === 'https:' && !url.port && ['www.zarinpal.com', 'sandbox.zarinpal.com'].includes(url.hostname) && /^\/pg\/StartPay\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return url.href
  } catch { /* Invalid gateway destinations are never followed. */ }
  return null
}

export function paymentSucceeded(data: unknown): boolean {
  return typeof data === 'object' && data !== null && 'success' in data && data.success === true
}

export function shippingCost(method: { base_cost: string | number; free_shipping_threshold: string | number | null }, subtotal: number): number {
  if (method.free_shipping_threshold !== null && subtotal >= Number(method.free_shipping_threshold)) return 0
  return Math.max(0, Number(method.base_cost) || 0)
}
