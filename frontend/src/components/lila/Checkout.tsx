'use client'

import Link from 'next/link'
import { ArrowLeft, ChevronLeft, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import apiClient, { addressAPI, couponAPI, orderAPI, paymentAPI, shippingAPI } from '@/lib/api/endpoints'
import { checkoutSchema, checkoutAttemptSchema, safePaymentUrl, shippingCost, type CheckoutFields, type CheckoutAttempt } from '@/lib/lila/validation'
import { useLilaStore } from '@/store/lila-store'
import { useAuthStore } from '@/store/authStore'
import { cartTotals } from '@/lib/lila/commerce'
import { formatPrice } from '@/lib/lila/catalog'
import { useHydrated } from '@/lib/use-hydrated'
import { EmptyState } from './ProductCard'
import { CheckoutItems, type CheckoutOrderItem } from './CheckoutItems'
import { Button } from '@/components/ui/button'
import './lila-checkout.css'

type Address = { id: number; title: string; full_name: string; mobile: string; province: string; city: string; address: string; postal_code: string; is_default: boolean }
type Shipping = { id: number; name: string; description: string; base_cost: string; free_shipping_threshold: string | null; estimated_days_min: number; estimated_days_max: number }
type Config = { demo_mode: boolean; payment_ready: boolean; payment_provider: string }
type Order = { id: number; order_number: string; status: string; subtotal: string; shipping_cost: string; discount: string; tax: string; total: string; items: CheckoutOrderItem[] }
const list = <T,>(data: T[] | { results: T[] }): T[] => Array.isArray(data) ? data : data.results
const sessionKey = (userId: number) => `lila-checkout-attempt:${userId}`
function restoreAttempt(userId: number): CheckoutAttempt | null {
  try { const parsed = checkoutAttemptSchema.safeParse(JSON.parse(sessionStorage.getItem(sessionKey(userId)) || 'null')); return parsed.success ? parsed.data : null } catch { return null }
}
function checkoutError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return 'نشست شما پایان یافته است. دوباره وارد شوید؛ سفارش ثبت‌شده در حساب شما محفوظ است.'
    const data = error.response?.data
    const message = data?.error || data?.detail
    if (typeof message === 'string') return message
    if (data && typeof data === 'object') {
      const field = Object.values(data).find(value => Array.isArray(value) && typeof value[0] === 'string')
      if (Array.isArray(field)) return field.join(' ')
    }
  }
  return 'ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید یا سفارش‌ها را بررسی کنید.'
}

export function Checkout() {
  const hydrated = useHydrated()
  const { user, isAuthenticated } = useAuthStore()
  if (!hydrated) return <div className="container-lila page-container"><p role="status">در حال آماده‌سازی خرید…</p></div>
  if (!isAuthenticated || !user) return <div className="container-lila page-container"><div className="checkout-success"><h1>برای تکمیل خرید وارد شوید</h1><p>سبد خریدتان پس از ورود به حساب متصل می‌شود.</p><Link className="lila-button button-primary" href="/auth/login?redirect=%2Fcheckout">ورود و ادامه خرید <ArrowLeft size={17} /></Link></div></div>
  return <AccountCheckout key={user.id} userId={user.id} fullName={user.full_name} mobile={user.mobile} />
}

function AccountCheckout({ userId, fullName, mobile }: { userId: number; fullName: string; mobile: string }) {
  const { cart, products, accountId, syncing, error: cartError, refreshCart, syncAccount } = useLilaStore()
  const queryClient = useQueryClient()
  const [attempt, setAttempt] = useState<CheckoutAttempt | null>(() => restoreAttempt(userId))
  const [selectedAddress, setSelectedAddress] = useState<number | 'new' | null>(null)
  const [shippingId, setShippingId] = useState<number | null>(null)
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState<{ code: string; discount: number; subtotal: number } | null>(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [couponMessage, setCouponMessage] = useState('')
  const [error, setServiceError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const totals = cartTotals(cart, products)
  const addresses = useQuery<Address[]>({ queryKey: ['checkout-addresses', userId], queryFn: async () => list<Address>((await addressAPI.list()).data), retry: false })
  const shipping = useQuery<Shipping[]>({ queryKey: ['checkout-shipping'], queryFn: async () => list<Shipping>((await shippingAPI.list()).data), retry: false })
  const config = useQuery<Config>({ queryKey: ['store-config'], queryFn: async () => (await apiClient.get('/auth/store-config/')).data, retry: false })
  const paymentReady = !config.isError && config.data?.payment_ready === true && typeof config.data.demo_mode === 'boolean'
  const order = useQuery<Order>({ queryKey: ['checkout-order', userId, attempt?.orderId], queryFn: async () => (await orderAPI.get(attempt!.orderId!)).data, enabled: Boolean(attempt?.orderId), retry: false })
  const chosenAddressId = selectedAddress === null ? (addresses.data?.find(a => a.is_default)?.id ?? addresses.data?.[0]?.id ?? 'new') : selectedAddress
  const chosenAddress = addresses.data?.find(a => a.id === chosenAddressId)
  const chosenShipping = shipping.data?.find(s => s.id === shippingId) ?? shipping.data?.[0]
  const discount = coupon?.subtotal === totals.subtotal && coupon.code === couponInput.trim().toUpperCase() ? coupon.discount : 0
  const delivery = chosenShipping ? shippingCost(chosenShipping, totals.subtotal) : 0
  const stable = accountId === userId && !syncing && !cartError
  const { register, handleSubmit, setError, formState: { errors } } = useForm<CheckoutFields>({ defaultValues: { name: fullName || '', phone: mobile || '', province: '', city: '', address: '', postal: '', notes: '', consent: false } })

  const saveAttempt = (value: CheckoutAttempt | null) => {
    // Persist before requests: a lost create response must be retried with the same key and payload.
    if (value) sessionStorage.setItem(sessionKey(userId), JSON.stringify(value))
    else sessionStorage.removeItem(sessionKey(userId))
    setAttempt(value)
  }
  const createOrder = async (current: CheckoutAttempt) => {
    const response = await apiClient.post<Order>('/orders/create_order/', current.payload, { headers: { 'Idempotency-Key': current.key } })
    if (!Number.isInteger(response.data.id) || response.data.id < 1) throw new Error('Invalid order response')
    const saved = { ...current, orderId: response.data.id }
    saveAttempt(saved)
    queryClient.setQueryData(['checkout-order', userId, saved.orderId], response.data)
    // The server emptied only the purchased cart. Fetch current rows; never delete a newer cart.
    await refreshCart().catch(() => setServiceError('سفارش ثبت شد؛ به‌روزرسانی سبد انجام نشد. سفارش را از همین صفحه ادامه دهید.'))
  }
  const submit = async (values: CheckoutFields) => {
    if (submitting.current || !stable || attempt || !chosenShipping || !paymentReady) return
    setServiceError('')
    const addressValues = chosenAddress ? { ...values, name: chosenAddress.full_name, phone: chosenAddress.mobile, province: chosenAddress.province, city: chosenAddress.city, address: chosenAddress.address, postal: chosenAddress.postal_code } : values
    const parsed = checkoutSchema.safeParse(addressValues)
    if (!parsed.success) { for (const issue of parsed.error.issues) setErrorField(issue.path[0] as keyof CheckoutFields, issue.message); return }
    if (couponInput.trim() && !discount) { setCouponMessage('ابتدا کد تخفیف را بررسی کنید.'); return }
    submitting.current = true; setBusy(true)
    try {
      let addressId = chosenAddress?.id
      if (!addressId) {
        const v = parsed.data
        const response = await addressAPI.create({ title: 'نشانی سفارش', full_name: v.name, mobile: v.phone, province: v.province, city: v.city, address: v.address, postal_code: v.postal, is_default: !addresses.data?.length })
        addressId = response.data.id
        setSelectedAddress(addressId!)
        await queryClient.invalidateQueries({ queryKey: ['checkout-addresses', userId] })
      }
      if (!addressId) throw new Error('Invalid address response')
      const current: CheckoutAttempt = { key: crypto.randomUUID(), payload: { address_id: addressId, shipping_method_id: chosenShipping.id, notes: parsed.data.notes, coupon_code: discount && coupon ? coupon.code : '' } }
      saveAttempt(current)
      await createOrder(current)
    } catch (error) {
      handleCreateError(error)
    } finally { submitting.current = false; setBusy(false) }
  }
  function setErrorField(name: keyof CheckoutFields, message: string) { setError(name, { message }, { shouldFocus: true }) }
  function handleCreateError(error: unknown) {
    // Definitive validation failures can be corrected. Preserve recovery through expired login, conflicts, and service failures.
    if (axios.isAxiosError(error) && error.response && [400, 404, 422].includes(error.response.status)) { saveAttempt(null); void refreshCart().catch(() => undefined) }
    setServiceError(checkoutError(error))
  }

  const recoverOrder = async () => {
    if (!attempt || attempt.orderId || submitting.current) return
    submitting.current = true; setBusy(true); setServiceError('')
    try { await createOrder(attempt) } catch (error) { handleCreateError(error) }
    finally { submitting.current = false; setBusy(false) }
  }
  const pay = async () => {
    if (!attempt?.orderId || submitting.current || !paymentReady) return
    submitting.current = true; setBusy(true); setServiceError('')
    try {
      const response = await paymentAPI.initiate(attempt.orderId, `${window.location.origin}/payment/verify`)
      const destination = safePaymentUrl(response.data.payment_url, window.location.origin, config.data?.demo_mode)
      if (!destination) throw new Error('نشانی درگاه معتبر نیست؛ وضعیت سفارش را بررسی کنید.')
      window.location.assign(destination)
    } catch (error) { setServiceError(axios.isAxiosError(error) ? checkoutError(error) : error instanceof Error ? error.message : checkoutError(error)); submitting.current = false; setBusy(false) }
  }
  const applyCoupon = async () => {
    if (couponBusy) return
    setCouponBusy(true); setCouponMessage(''); setCoupon(null)
    try {
      const code = couponInput.trim().toUpperCase()
      if (!code || code.length > 50) { setCouponMessage('کد تخفیف معتبر وارد کنید.'); return }
      const response = await couponAPI.validate(code, totals.subtotal)
      if (!Number.isFinite(Number(response.data.discount)) || Number(response.data.discount) <= 0) throw new Error('Invalid discount')
      setCoupon({ code: response.data.code, discount: Number(response.data.discount), subtotal: totals.subtotal })
      setCouponInput(response.data.code)
      setCouponMessage('کد تخفیف تأیید شد؛ هنگام ثبت سفارش دوباره بررسی می‌شود.')
    } catch (error) { setCouponMessage(checkoutError(error)) }
    finally { setCouponBusy(false) }
  }
  const fields: { name: keyof CheckoutFields; label: string; autoComplete: string; numeric?: boolean; phone?: boolean }[] = [
    { name: 'name', label: 'نام و نام خانوادگی گیرنده', autoComplete: 'name' },
    { name: 'phone', label: 'شماره موبایل', autoComplete: 'tel', phone: true },
    { name: 'province', label: 'استان', autoComplete: 'address-level1' },
    { name: 'city', label: 'شهر', autoComplete: 'address-level2' },
    { name: 'postal', label: 'کد پستی ده رقمی', autoComplete: 'postal-code', numeric: true },
  ]
  return <div className="container-lila page-container lila-checkout">
    <div className="breadcrumb"><Link href="/">خانه</Link><ChevronLeft size={12} /><Link href="/cart">سبد خرید</Link><ChevronLeft size={12} /><span>تکمیل خرید</span></div>
    <div className="page-heading"><h1>تکمیل خرید</h1><p>نشانی و روش ارسال را انتخاب کنید، سپس مبلغ نهایی سفارش را ببینید.</p></div>
    {config.data?.demo_mode === true && <div className="demo-notice"><ShieldCheck size={24} /><p><strong>درگاه آزمایشی فعال است.</strong> سفارش در فروشگاه ثبت می‌شود؛ پرداخت بانکی در این محیط شبیه‌سازی می‌شود و اطلاعات کارت دریافت نمی‌شود.</p></div>}
    {error && <div role="alert" className="checkout-service-error"><p>{error}</p><Link href="/auth/login?redirect=%2Fcheckout">ورود دوباره</Link> · <Link href="/orders">پیگیری سفارش‌ها</Link></div>}
    {attempt ? <div className="checkout-grid checkout-review">
      <section className="checkout-form" aria-live="polite">
        {attempt.orderId ? <>
          <h2>سفارش {order.data?.order_number || `#${attempt.orderId}`} ثبت شد</h2>
          <p className="muted-copy">مبلغ زیر از سفارش ثبت‌شده فروشگاه دریافت شده است. برای تکمیل خرید، پرداخت را ادامه دهید.</p>
          {order.isPending ? <p role="status">در حال دریافت مبلغ نهایی…</p> : order.isError ? <><p role="alert">دریافت سفارش انجام نشد.</p><Button onClick={() => void order.refetch()}>تلاش دوباره</Button></> : order.data && <>
            <CheckoutItems items={order.data.items} />
            <OrderTotals order={order.data} />
            {order.data.status === 'pending' ? <Button disabled={busy || !paymentReady} onClick={() => void pay()} className="full-width">{busy ? 'در حال اتصال به درگاه…' : config.data?.demo_mode === true ? 'ادامه به درگاه آزمایشی' : config.data?.demo_mode === false ? 'پرداخت سفارش' : 'در حال بررسی درگاه…'}<ArrowLeft size={17} /></Button> : <p>این سفارش در وضعیت قابل پرداخت نیست. جزئیات را در حساب خود ببینید.</p>}
          </>}
          <Link className="checkout-text-link" href={`/orders/${attempt.orderId}`}>مشاهده و پیگیری سفارش</Link>
          <Button variant="outline" disabled={busy} onClick={() => saveAttempt(null)}>بازگشت برای خرید بعدی</Button>
        </> : <>
          <h2>بررسی نتیجه ثبت سفارش</h2><p className="muted-copy">نتیجه درخواست قبلی مشخص نیست. ادامه با همان شناسه انجام می‌شود تا سفارش تکراری ثبت نشود.</p>
          <Button disabled={busy || syncing || accountId !== userId} onClick={() => void recoverOrder()}>{busy ? 'در حال بررسی…' : 'بررسی و ادامه ثبت سفارش'}</Button><Link className="checkout-text-link" href="/orders">بررسی سفارش‌ها</Link>
        </>}
        {(!paymentReady || config.isError) && <p role="alert" className="form-error">سرویس پرداخت آماده نیست. سفارش شما قابل پیگیری است؛ بعداً دوباره تلاش کنید.</p>}
        {(config.isError || config.data?.payment_ready === false) && <Button variant="outline" onClick={() => void config.refetch()}>بررسی دوباره پرداخت</Button>}
      </section>
    </div> : !cart.length && stable ? <EmptyState title="اول یک کیف انتخاب کنید" description="برای تکمیل خرید، انتخاب دوست‌داشتنی‌تان را به سبد اضافه کنید." icon="♧" /> : <div className="checkout-grid">
      <div className="checkout-main">
      <CheckoutItems cart={cart} products={products} />
      <form className="checkout-form" noValidate onSubmit={event => void handleSubmit(submit)(event)}>
        {(!stable || cartError) && <div role="status" className="checkout-service-error"><p>{cartError || 'در حال همگام‌سازی سبد حساب شما…'}</p>{cartError && <Button type="button" variant="outline" onClick={() => void syncAccount(userId).catch(() => undefined)}>تلاش دوباره</Button>}</div>}
        <h2>نشانی گیرنده</h2>
        {addresses.isPending ? <p role="status">در حال دریافت نشانی‌ها…</p> : addresses.isError ? <div role="alert"><p>دریافت نشانی‌ها انجام نشد.</p><Button type="button" variant="outline" onClick={() => void addresses.refetch()}>تلاش دوباره</Button></div> : <>
          <label className="form-field" htmlFor="checkout-address-select">انتخاب نشانی<select id="checkout-address-select" value={chosenAddressId} onChange={event => setSelectedAddress(event.target.value === 'new' ? 'new' : Number(event.target.value))}>{addresses.data?.map(address => <option key={address.id} value={address.id}>{address.title} — {address.city}، {address.address}</option>)}<option value="new">افزودن نشانی جدید</option></select></label>
          {chosenAddress ? <div className="checkout-address-card"><strong>{chosenAddress.full_name}</strong><p>{chosenAddress.province}، {chosenAddress.city}، {chosenAddress.address}</p><p>کد پستی: {chosenAddress.postal_code} · موبایل: {chosenAddress.mobile}</p><Link href="/addresses">ویرایش نشانی‌ها</Link></div> : <div className="checkout-fields">
            {fields.map(field => <label key={field.name} className="form-field" htmlFor={`checkout-${field.name}`}>{field.label}<input id={`checkout-${field.name}`} autoComplete={field.autoComplete} type={field.phone ? 'tel' : 'text'} inputMode={field.numeric ? 'numeric' : field.phone ? 'tel' : undefined} dir={field.numeric || field.phone ? 'ltr' : undefined} {...register(field.name)} aria-invalid={!!errors[field.name]} aria-describedby={errors[field.name] ? `error-${field.name}` : undefined} />{errors[field.name] && <span className="form-error" id={`error-${field.name}`}>{errors[field.name]?.message}</span>}</label>)}
            <label className="form-field address-field" htmlFor="checkout-address">نشانی کامل<textarea id="checkout-address" autoComplete="street-address" {...register('address')} aria-invalid={!!errors.address} aria-describedby={errors.address ? 'error-address' : undefined} />{errors.address && <span className="form-error" id="error-address">{errors.address.message}</span>}<small className="muted-copy">نشانی جدید هنگام ثبت سفارش در حساب شما ذخیره می‌شود.</small></label>
          </div>}
          {chosenAddress && ['name', 'phone', 'province', 'city', 'postal', 'address'].some(key => errors[key as keyof CheckoutFields]) && <p role="alert" className="form-error">اطلاعات نشانی ذخیره‌شده کامل نیست؛ آن را ویرایش یا نشانی جدید وارد کنید.</p>}
        </>}
        <h2>روش ارسال</h2>
        {shipping.isPending ? <p>در حال دریافت روش‌های ارسال…</p> : shipping.isError ? <div role="alert"><p>دریافت روش‌های ارسال انجام نشد.</p><Button type="button" variant="outline" onClick={() => void shipping.refetch()}>تلاش دوباره</Button></div> : !shipping.data?.length ? <p role="alert" className="form-error">روش ارسال فعالی وجود ندارد؛ با فروشگاه تماس بگیرید.</p> : <fieldset className="checkout-shipping"><legend className="sr-only">روش ارسال سفارش</legend>{shipping.data.map(method => <label key={method.id}><input type="radio" name="shipping" value={method.id} checked={chosenShipping?.id === method.id} onChange={() => setShippingId(method.id)} /><span><strong>{method.name} — {shippingCost(method, totals.subtotal) ? `${formatPrice(shippingCost(method, totals.subtotal))} تومان` : 'رایگان'}</strong><small>{method.description} · حدود {method.estimated_days_min} تا {method.estimated_days_max} روز</small>{method.free_shipping_threshold !== null && <small>ارسال رایگان از {formatPrice(Number(method.free_shipping_threshold))} تومان</small>}</span></label>)}</fieldset>}
        <label className="form-field" htmlFor="checkout-notes">توضیحات سفارش (اختیاری)<textarea id="checkout-notes" maxLength={1000} {...register('notes')} aria-invalid={!!errors.notes} aria-describedby={errors.notes ? 'error-notes' : undefined} />{errors.notes && <span className="form-error" id="error-notes">{errors.notes.message}</span>}</label>
        <label className="checkout-consent"><input type="checkbox" {...register('consent')} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'error-consent' : undefined} /><span>نشانی و اطلاعات سفارش را بررسی و تأیید می‌کنم.</span></label>
        {errors.consent && <p className="form-error" id="error-consent">{errors.consent.message}</p>}
        {!paymentReady && <p role="alert" className="form-error">{config.isPending ? 'در حال بررسی سرویس پرداخت…' : 'سرویس پرداخت در دسترس نیست. پس از آماده‌شدن سرویس، ثبت سفارش امکان‌پذیر است.'}</p>}
        {(config.isError || config.data?.payment_ready === false) && <Button type="button" variant="outline" onClick={() => void config.refetch()}>بررسی دوباره پرداخت</Button>}
        <Button type="submit" disabled={busy || !stable || !cart.length || !paymentReady || !chosenShipping || addresses.isError || addresses.isPending || shipping.isError} className="full-width">{busy ? 'در حال ثبت سفارش…' : 'ثبت سفارش و مشاهده مبلغ نهایی'}<ArrowLeft size={17} /></Button>
      </form>
      </div>
      <aside className="cart-summary"><h2>خلاصه سبد شما</h2><dl><div><dt>جمع کالاها ({totals.count.toLocaleString('fa-IR')})</dt><dd>{formatPrice(totals.subtotal)} تومان</dd></div><div><dt>هزینه ارسال</dt><dd>{chosenShipping ? `${formatPrice(delivery)} تومان` : 'انتخاب روش ارسال'}</dd></div>{discount > 0 && <div className="savings"><dt>تخفیف کد</dt><dd>{formatPrice(discount)} تومان</dd></div>}<div className="summary-total"><dt>جمع برآوردی</dt><dd>{formatPrice(Math.max(0, totals.subtotal + delivery - discount))} تومان</dd></div></dl>
        <label className="form-field" htmlFor="checkout-coupon">کد تخفیف<input id="checkout-coupon" value={couponInput} maxLength={50} onChange={event => { setCouponInput(event.target.value); setCouponMessage(''); setCoupon(null) }} /></label><Button type="button" variant="outline" disabled={couponBusy || !stable || !couponInput.trim()} onClick={() => void applyCoupon()}>{couponBusy ? 'در حال بررسی…' : 'بررسی کد تخفیف'}</Button>{couponMessage && <p role="status" className="muted-copy">{couponMessage}</p>}
        <p className="muted-copy">قیمت و موجودی هنگام ثبت توسط فروشگاه بررسی می‌شود. مبلغ قطعی سفارش را پیش از ورود به درگاه خواهید دید.</p>
      </aside>
    </div>}
  </div>
}

function OrderTotals({ order }: { order: Order }) {
  return <dl className="checkout-order-totals">{[['جمع کالاها', order.subtotal], ['ارسال', order.shipping_cost], ['تخفیف', order.discount], ['مالیات', order.tax], ['مبلغ نهایی', order.total]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{formatPrice(Number(value))} تومان</dd></div>)}</dl>
}
