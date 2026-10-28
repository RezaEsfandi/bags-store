'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CreditCard, MapPin, Package, Pencil, X } from 'lucide-react'
import { useParams } from 'next/navigation'
import { toast } from 'react-hot-toast'
import ReturnRequestPanel from '@/components/store/ReturnRequestPanel'
import AccountShell from '@/components/store/AccountShell'
import { EmptyState } from '@/components/store/StorePrimitives'
import { addressAPI, orderAPI, paymentAPI } from '@/lib/api/endpoints'
import { formatPrice, resolveMediaUrl } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'
import { useStoreConfig } from '@/components/lila/CatalogProvider'
import { safePaymentUrl } from '@/lib/lila/validation'
import { isLocalMedia } from '@/lib/lila/api-catalog'

const labels: Record<string, string> = { pending: 'در انتظار پرداخت', paid: 'پرداخت‌شده', processing: 'در حال آماده‌سازی', shipped: 'ارسال‌شده', delivered: 'تحویل‌شده', cancelled: 'لغوشده', refunded: 'بازگشت وجه' }

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { isAuthenticated, user } = useAuthStore()
  const queryClient = useQueryClient()
  const config = useStoreConfig()
  const [addressOpen, setAddressOpen] = useState(false)
  const { data: order, isLoading, isError, refetch } = useQuery({ queryKey: ['order', id, user?.id], queryFn: async () => (await orderAPI.get(Number(id))).data, enabled: isAuthenticated && Boolean(id) })
  const { data: addressData } = useQuery({ queryKey: ['addresses', user?.id], queryFn: async () => (await addressAPI.list()).data, enabled: isAuthenticated && addressOpen })
  const addresses = addressData?.results || addressData || []
  const updateAddress = useMutation({ mutationFn: (addressId: number) => orderAPI.updateAddress(Number(id), addressId), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['order', id] }); setAddressOpen(false); toast.success('آدرس سفارش تغییر کرد') }, onError: (error: any) => toast.error(error.response?.data?.error || 'تغییر آدرس انجام نشد') })
  const pay = useMutation({
    mutationFn: async () => {
      if (!config.data?.payment_ready) throw new Error('درگاه پرداخت در دسترس نیست.')
      const { data } = await paymentAPI.initiate(order.id, `${window.location.origin}/payment/verify`)
      const destination = safePaymentUrl(data.payment_url, window.location.origin, config.data.demo_mode === true)
      if (!destination) throw new Error('نشانی درگاه پرداخت معتبر نیست. از فروشگاه پیگیری کنید.')
      return destination
    },
    onSuccess: destination => window.location.assign(destination),
    onError: failure => toast.error(failure instanceof Error && !('response' in failure) ? failure.message : 'اتصال به درگاه انجام نشد'),
  })

  if (isError) return <AccountShell title="جزئیات سفارش" description="محصولات، آدرس تحویل، وضعیت و مبالغ این سفارش."><EmptyState icon={<Package className="h-6 w-6" />} title="دریافت جزئیات سفارش انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">تلاش دوباره</button>} /></AccountShell>

  return <AccountShell title={order ? `سفارش #${order.order_number || order.id}` : 'جزئیات سفارش'} description="محصولات، آدرس تحویل، وضعیت و مبالغ این سفارش.">{isLoading ? <div className="h-80 animate-pulse rounded-store bg-cream-100" /> : !order ? <EmptyState icon={<Package className="h-6 w-6" />} title="سفارش پیدا نشد" action={<Link href="/orders" className="text-sm font-bold text-primary-700">بازگشت به سفارش‌ها</Link>} /> : <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"><div className="space-y-5"><ReturnRequestPanel orderId={order.id} status={order.status} userId={user?.id} /><section className="rounded-store border border-line bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-ink-muted">وضعیت سفارش</p><h2 className="mt-1 text-xl font-black text-ink">{labels[order.status] || order.status}</h2></div><span className="rounded-full bg-primary-50 px-3 py-2 text-xs font-bold text-primary-800">ثبت: {new Date(order.created_at).toLocaleDateString('fa-IR')}</span></div></section><section className="rounded-store border border-line bg-white p-5 shadow-sm"><h2 className="text-xl font-black text-ink">محصولات سفارش</h2><div className="mt-4 divide-y divide-line">{(order.items || []).map((item: any) => <article key={item.id} className="flex gap-3 py-4 first:pt-0 last:pb-0"><div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-cream-100"><Image src={resolveMediaUrl(item.product_image)} unoptimized={isLocalMedia(resolveMediaUrl(item.product_image))} alt={item.product_name} fill sizes="64px" className="object-cover" /></div><div className="min-w-0 flex-1"><Link href={`/products/${item.product_slug || item.product_id}`} className="font-black text-ink hover:text-primary-700">{item.product_name}</Link><p className="mt-1 text-xs text-ink-muted">{[item.variant_size || item.size_name, item.variant_color || item.color_name].filter(Boolean).join(' · ')} · {Number(item.quantity).toLocaleString('fa-IR')} عدد</p><p className="mt-2 text-xs font-bold text-ink">{formatPrice(Number(item.price) * Number(item.quantity))}</p></div></article>)}</div></section><section className="rounded-store border border-line bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-black text-ink"><MapPin className="h-5 w-5" />آدرس تحویل</h2>{order.status === 'pending' && <button type="button" onClick={() => setAddressOpen(true)} className="inline-flex items-center gap-1 text-xs font-bold text-primary-700"><Pencil className="h-3.5 w-3.5" />تغییر</button>}</div><p className="mt-4 text-sm font-bold text-ink">{order.shipping_full_name} · {order.shipping_mobile}</p><p className="mt-2 text-sm leading-7 text-ink-muted">{order.shipping_province}، {order.shipping_city}، {order.shipping_address}<br />کد پستی: {order.shipping_postal_code}</p></section>{order.notes && <section className="rounded-store border border-line bg-white p-5"><h2 className="font-black text-ink">یادداشت سفارش</h2><p className="mt-3 text-sm leading-7 text-ink-muted">{order.notes}</p></section>}</div><aside className="rounded-store border border-line bg-white p-5 shadow-card xl:sticky xl:top-40"><h2 className="font-black text-ink">خلاصه مالی</h2><dl className="mt-5 space-y-3 text-sm"><Row label="جمع کالاها" value={formatPrice(order.subtotal || 0)} /><Row label="ارسال" value={Number(order.shipping_cost) ? formatPrice(order.shipping_cost) : 'رایگان'} />{Number(order.discount) > 0 && <Row label="تخفیف" value={`- ${formatPrice(order.discount)}`} />}<div className="flex justify-between border-t border-line pt-4 font-black"><dt>مبلغ نهایی</dt><dd className="text-primary-700">{formatPrice(order.total || 0)}</dd></div></dl>{order.status === 'pending' && <button type="button" onClick={() => pay.mutate()} disabled={pay.isPending || !config.data?.payment_ready} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-black text-white disabled:opacity-50"><CreditCard className="h-4 w-4" />{pay.isPending ? 'در حال انتقال…' : config.isPending ? 'در حال بررسی درگاه…' : !config.data?.payment_ready ? 'درگاه پرداخت در دسترس نیست' : config.data.demo_mode ? 'پرداخت آزمایشی سفارش' : 'پرداخت سفارش'}</button>}{order.status === 'pending' && config.data?.demo_mode === true && <p className="mt-3 text-xs leading-6 text-amber-800">درگاه آزمایشی فعال است؛ پرداخت بانکی شبیه‌سازی می‌شود و اطلاعات کارت دریافت نمی‌شود.</p>}{order.status === 'pending' && config.isError && <button type="button" onClick={() => void config.refetch()} className="mt-3 text-xs font-bold text-primary-700">بررسی دوباره درگاه</button>}{order.status === 'delivered' && <Link href={`/reviews/new?order=${order.id}`} className="mt-5 block rounded-xl bg-secondary-600 py-3 text-center text-sm font-black text-white">ثبت نظر برای محصولات</Link>}</aside></div>}{addressOpen && <div className="fixed inset-0 z-[90] grid place-items-center p-4"><button aria-label="بستن انتخاب آدرس" onClick={() => setAddressOpen(false)} className="absolute inset-0 bg-ink/40" /><div role="dialog" aria-label="انتخاب آدرس تحویل" className="relative max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-store bg-white p-5 shadow-soft"><button aria-label="بستن" onClick={() => setAddressOpen(false)} className="absolute left-4 top-4"><X className="h-5 w-5" /></button><h2 className="text-xl font-black text-ink">انتخاب آدرس</h2><div className="mt-5 space-y-3">{addresses.map((address: any) => <button key={address.id} type="button" onClick={() => updateAddress.mutate(address.id)} className="w-full rounded-xl border border-line bg-cream-50 p-4 text-right"><strong className="text-ink">{address.title || 'آدرس'}</strong><span className="mt-2 block text-xs leading-6 text-ink-muted">{address.province}، {address.city}، {address.address}</span></button>)}</div></div></div>}</AccountShell>
}

function Row({ label, value }: { label: string; value: string }) { return <div className="flex justify-between gap-3 text-ink-muted"><dt>{label}</dt><dd className="font-bold text-ink">{value}</dd></div> }
