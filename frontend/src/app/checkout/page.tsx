'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CreditCard, MapPin, PackageCheck, Plus, Tag, Truck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import CheckoutProgress from '@/components/store/CheckoutProgress'
import OrderSummary from '@/components/store/OrderSummary'
import { Breadcrumbs, EmptyState, PageHeroBanner } from '@/components/store/StorePrimitives'
import { addressAPI, cartAPI, couponAPI, orderAPI, paymentAPI, shippingAPI } from '@/lib/api/endpoints'
import { STORE_ASSETS } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'

type Address = {
  id: number
  title: string
  full_name: string
  mobile: string
  province: string
  city: string
  address: string
  postal_code: string
  is_default: boolean
}

type ShippingMethod = {
  id: number
  name: string
  description?: string
  base_cost: number | string
  free_shipping_threshold?: number | string | null
  estimated_days_min: number
  estimated_days_max: number
}

type AppliedCoupon = { code: string; description?: string; discount: number | string }

const emptyAddress = { title: '', full_name: '', mobile: '', province: '', city: '', address: '', postal_code: '', is_default: false }

export default function CheckoutPage() {
  const router = useRouter()
  const { items, totalPrice } = useCartStore()
  const { isAuthenticated } = useAuthStore()
  const [mounted, setMounted] = useState(false)
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<number | null>(null)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [addressForm, setAddressForm] = useState(emptyAddress)
  const [notes, setNotes] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!mounted) return
    if (!isAuthenticated) router.replace('/auth/login?redirect=/checkout')
    else if (items.length === 0) router.replace('/cart')
  }, [isAuthenticated, items.length, mounted, router])

  const { data: addresses = [], isLoading: loadingAddresses, refetch: refetchAddresses } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: async () => { const data = (await addressAPI.list()).data; return data?.results || data || [] },
    enabled: mounted && isAuthenticated,
  })
  const { data: shippingMethods = [], isLoading: loadingShipping } = useQuery<ShippingMethod[]>({
    queryKey: ['shipping-methods'],
    queryFn: async () => { const data = (await shippingAPI.list()).data; return data?.results || data || [] },
    enabled: mounted && isAuthenticated,
  })

  useEffect(() => {
    if (selectedAddressId || addresses.length === 0) return
    setSelectedAddressId((addresses.find((address) => address.is_default) || addresses[0]).id)
  }, [addresses, selectedAddressId])
  useEffect(() => {
    if (!selectedShippingMethodId && shippingMethods.length) setSelectedShippingMethodId(shippingMethods[0].id)
  }, [selectedShippingMethodId, shippingMethods])

  const selectedShippingMethod = useMemo(() => shippingMethods.find((method) => method.id === selectedShippingMethodId), [selectedShippingMethodId, shippingMethods])
  const shippingCost = selectedShippingMethod
    ? selectedShippingMethod.free_shipping_threshold !== null && selectedShippingMethod.free_shipping_threshold !== undefined && totalPrice >= Number(selectedShippingMethod.free_shipping_threshold)
      ? 0
      : Number(selectedShippingMethod.base_cost)
    : 0
  const discountAmount = Number(appliedCoupon?.discount || 0)
  const payableTotal = Math.max(0, Number(totalPrice) + shippingCost - discountAmount)

  const createAddressMutation = useMutation({
    mutationFn: () => addressAPI.create(addressForm),
    onSuccess: async (response) => {
      setAddressForm(emptyAddress)
      setShowAddressForm(false)
      setSelectedAddressId(response.data.id)
      await refetchAddresses()
      toast.success('آدرس با موفقیت اضافه شد')
    },
    onError: () => toast.error('افزودن آدرس انجام نشد'),
  })

  const applyCouponMutation = useMutation({
    mutationFn: () => couponAPI.validate(couponCode.trim(), Number(totalPrice)),
    onSuccess: (response) => {
      setAppliedCoupon(response.data)
      setCouponCode(response.data.code)
      toast.success('کد تخفیف اعمال شد')
    },
    onError: (error: any) => {
      setAppliedCoupon(null)
      toast.error(error.response?.data?.error || 'کد تخفیف معتبر نیست')
    },
  })

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      try { await cartAPI.clear() } catch { /* an absent cart is safe to rebuild */ }
      for (const item of items) await cartAPI.addItem(item.variantId, item.quantity)
      return orderAPI.create(selectedAddressId!, notes, { couponCode: appliedCoupon?.code || '', shippingMethodId: selectedShippingMethodId })
    },
    onSuccess: async (response) => {
      const orderId = response.data.id
      toast.success('سفارش ثبت شد؛ در حال اتصال به درگاه')
      try {
        const paymentResponse = await paymentAPI.initiate(orderId, `${window.location.origin}/payment/verify`)
        if (paymentResponse.data.payment_url) window.location.assign(paymentResponse.data.payment_url)
      } catch {
        toast.error('اتصال به درگاه انجام نشد')
        router.push(`/orders/${orderId}`)
      }
    },
    onError: (error: any) => toast.error(error.response?.data?.error || error.response?.data?.message || 'ثبت سفارش انجام نشد'),
  })

  const submitAddress = (event: FormEvent) => {
    event.preventDefault()
    createAddressMutation.mutate()
  }

  if (!mounted || !isAuthenticated || items.length === 0) return null

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-[1380px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'سبد خرید', href: '/cart' }, { label: 'تکمیل سفارش' }]} className="mb-4" />
        <PageHeroBanner image={STORE_ASSETS.seasonal} eyebrow="خریدی امن برای لبخندهای کوچک" title="تکمیل سفارش" description="آدرس، روش ارسال و پرداخت را مرور کنید؛ باقی مسیر را با خیال راحت به ما بسپارید." className="min-h-40" />
        <div className="mt-5"><CheckoutProgress current={2} /></div>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
          <main className="space-y-5">
            <section className="rounded-store border border-line bg-white p-5 shadow-sm md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-primary-700">۱. اطلاعات ارسال</p><h2 className="mt-1 flex items-center gap-2 text-xl font-black text-ink"><MapPin className="h-5 w-5" />آدرس تحویل</h2></div><button type="button" onClick={() => setShowAddressForm((value) => !value)} className="inline-flex items-center gap-1 text-xs font-bold text-primary-700"><Plus className="h-4 w-4" />{showAddressForm ? 'انصراف' : 'افزودن آدرس جدید'}</button></div>

              {showAddressForm ? (
                <form onSubmit={submitAddress} className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="عنوان آدرس" value={addressForm.title} onChange={(value) => setAddressForm({ ...addressForm, title: value })} placeholder="مثلاً خانه" />
                  <Field label="نام گیرنده" value={addressForm.full_name} onChange={(value) => setAddressForm({ ...addressForm, full_name: value })} />
                  <Field label="شماره تماس" value={addressForm.mobile} onChange={(value) => setAddressForm({ ...addressForm, mobile: value })} inputMode="tel" />
                  <Field label="استان" value={addressForm.province} onChange={(value) => setAddressForm({ ...addressForm, province: value })} />
                  <Field label="شهر" value={addressForm.city} onChange={(value) => setAddressForm({ ...addressForm, city: value })} />
                  <Field label="کد پستی" value={addressForm.postal_code} onChange={(value) => setAddressForm({ ...addressForm, postal_code: value })} inputMode="numeric" />
                  <label className="sm:col-span-2 text-xs font-bold text-ink-soft">آدرس کامل<textarea required rows={3} value={addressForm.address} onChange={(event) => setAddressForm({ ...addressForm, address: event.target.value })} className="mt-2 w-full rounded-xl border border-line bg-cream-50 px-3 py-3 text-sm font-normal text-ink outline-none focus:border-primary-500" /></label>
                  <label className="flex items-center gap-2 text-xs text-ink-muted"><input type="checkbox" checked={addressForm.is_default} onChange={(event) => setAddressForm({ ...addressForm, is_default: event.target.checked })} className="accent-primary-600" />آدرس پیش‌فرض من باشد</label>
                  <button type="submit" disabled={createAddressMutation.isPending} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">ذخیره آدرس</button>
                </form>
              ) : loadingAddresses ? <p className="mt-5 text-sm text-ink-muted">در حال دریافت آدرس‌ها…</p> : addresses.length ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">{addresses.map((address) => <label key={address.id} className={`cursor-pointer rounded-xl border p-4 transition ${selectedAddressId === address.id ? 'border-primary-500 bg-primary-50' : 'border-line bg-cream-50'}`}><div className="flex items-start gap-3"><input type="radio" name="address" checked={selectedAddressId === address.id} onChange={() => setSelectedAddressId(address.id)} className="mt-1 accent-primary-600" /><div><p className="font-black text-ink">{address.title}</p><p className="mt-2 text-xs leading-6 text-ink-muted">{address.full_name} · {address.mobile}<br />{address.province}، {address.city}، {address.address}<br />کد پستی: {address.postal_code}</p></div></div></label>)}</div>
              ) : <div className="mt-5"><EmptyState title="آدرسی ثبت نشده" description="برای ادامه سفارش، یک آدرس تحویل اضافه کنید." /></div>}
            </section>

            <section className="rounded-store border border-line bg-white p-5 shadow-sm md:p-6">
              <p className="text-xs font-bold text-primary-700">۲. روش ارسال</p><h2 className="mt-1 flex items-center gap-2 text-xl font-black text-ink"><Truck className="h-5 w-5" />انتخاب روش ارسال</h2>
              {loadingShipping ? <p className="mt-5 text-sm text-ink-muted">در حال دریافت روش‌های ارسال…</p> : shippingMethods.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2">{shippingMethods.map((method) => {
                const cost = method.free_shipping_threshold !== null && method.free_shipping_threshold !== undefined && totalPrice >= Number(method.free_shipping_threshold) ? 0 : Number(method.base_cost)
                return <label key={method.id} className={`cursor-pointer rounded-xl border p-4 ${selectedShippingMethodId === method.id ? 'border-primary-500 bg-primary-50' : 'border-line bg-cream-50'}`}><div className="flex items-start gap-3"><input type="radio" name="shipping" checked={selectedShippingMethodId === method.id} onChange={() => setSelectedShippingMethodId(method.id)} className="mt-1 accent-primary-600" /><div className="flex-1"><div className="flex justify-between gap-3"><p className="font-black text-ink">{method.name}</p><span className="text-xs font-bold text-primary-700">{cost === 0 ? 'رایگان' : `${cost.toLocaleString('fa-IR')} تومان`}</span></div>{method.description && <p className="mt-2 text-xs text-ink-muted">{method.description}</p>}<p className="mt-1 text-[10px] text-ink-muted">تحویل تقریبی {method.estimated_days_min.toLocaleString('fa-IR')} تا {method.estimated_days_max.toLocaleString('fa-IR')} روز کاری</p></div></div></label>
              })}</div> : <p className="mt-5 text-sm text-ink-muted">روش ارسال فعالی پیدا نشد.</p>}
            </section>

            <section className="rounded-store border border-line bg-white p-5 shadow-sm md:p-6">
              <p className="text-xs font-bold text-primary-700">۳. روش پرداخت</p><h2 className="mt-1 flex items-center gap-2 text-xl font-black text-ink"><CreditCard className="h-5 w-5" />پرداخت آنلاین</h2>
              <div className="mt-5 rounded-xl border border-primary-500 bg-primary-50 p-4"><div className="flex items-center gap-3"><span className="h-4 w-4 rounded-full border-4 border-primary-600 bg-white" /><div><p className="font-black text-ink">درگاه پرداخت امن زرین‌پال</p><p className="mt-1 text-xs text-ink-muted">پرداخت با همه کارت‌های عضو شتاب</p></div></div></div>
            </section>

            <section className="grid gap-5 rounded-store border border-line bg-white p-5 shadow-sm md:grid-cols-2 md:p-6">
              <div><h2 className="flex items-center gap-2 font-black text-ink"><Tag className="h-5 w-5" />کد تخفیف</h2><div className="mt-3 flex gap-2"><label className="sr-only" htmlFor="coupon-code">کد تخفیف</label><input id="coupon-code" aria-label="کد تخفیف" value={couponCode} onChange={(event) => { const value = event.target.value.toUpperCase(); setCouponCode(value); if (appliedCoupon?.code !== value) setAppliedCoupon(null) }} dir="ltr" className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2 text-sm uppercase outline-none focus:border-primary-500" placeholder="KID20" /><button type="button" onClick={() => applyCouponMutation.mutate()} disabled={!couponCode.trim() || applyCouponMutation.isPending} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white disabled:opacity-40">اعمال کد</button></div>{appliedCoupon && <p className="mt-2 text-xs font-bold text-secondary-700">{appliedCoupon.description || 'کد تخفیف با موفقیت اعمال شد'}</p>}</div>
              <label className="text-sm font-black text-ink">توضیحات سفارش <span className="font-normal text-ink-muted">(اختیاری)</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="mt-3 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal outline-none focus:border-primary-500" placeholder="اگر نکته‌ای برای سفارش دارید بنویسید…" /></label>
            </section>
          </main>

          <div className="lg:sticky lg:top-40">
            <OrderSummary items={items} subtotal={Number(totalPrice)} shipping={shippingCost} discount={discountAmount} total={payableTotal} action={<><button type="button" onClick={() => createOrderMutation.mutate()} disabled={!selectedAddressId || !selectedShippingMethodId || createOrderMutation.isPending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-black text-white transition hover:bg-primary-500 disabled:bg-stone-300"><PackageCheck className="h-5 w-5" />{createOrderMutation.isPending ? 'در حال ثبت سفارش…' : 'پرداخت و ثبت سفارش'}</button><p className="mt-3 text-center text-[10px] leading-5 text-ink-muted">با ثبت سفارش، قوانین خرید دنیای کوچولو را می‌پذیرید.</p></>} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; inputMode?: 'text' | 'tel' | 'numeric' }) {
  return <label className="text-xs font-bold text-ink-soft">{label}<input required value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} inputMode={inputMode} className="mt-2 w-full rounded-xl border border-line bg-cream-50 px-3 py-3 text-sm font-normal text-ink outline-none focus:border-primary-500" /></label>
}
