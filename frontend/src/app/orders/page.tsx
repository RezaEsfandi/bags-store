'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Package } from 'lucide-react'
import AccountShell from '@/components/store/AccountShell'
import { EmptyState, LoadingSkeleton } from '@/components/store/StorePrimitives'
import { orderAPI } from '@/lib/api/endpoints'
import { formatPrice } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'

type Order = { id: number; order_number: string; status: string; total?: number | string; total_amount?: number | string; items_count?: number; created_at: string; paid_at?: string | null }
const labels: Record<string, string> = { pending: 'در انتظار پرداخت', paid: 'پرداخت‌شده', processing: 'در حال آماده‌سازی', shipped: 'ارسال‌شده', delivered: 'تحویل‌شده', cancelled: 'لغوشده', refunded: 'بازگشت وجه' }
const styles: Record<string, string> = { pending: 'bg-amber-50 text-amber-800', paid: 'bg-secondary-100 text-secondary-800', processing: 'bg-primary-50 text-primary-800', shipped: 'bg-blue-50 text-blue-800', delivered: 'bg-emerald-50 text-emerald-800', cancelled: 'bg-red-50 text-red-700', refunded: 'bg-stone-100 text-stone-700' }

export default function OrdersPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['orders'], queryFn: async () => (await orderAPI.list()).data, enabled: isAuthenticated })
  const orders: Order[] = data?.results || data || []
  return <AccountShell title="سفارش‌های من" description="وضعیت آماده‌سازی، ارسال و پرداخت همه سفارش‌ها را اینجا دنبال کنید.">{isLoading ? <LoadingSkeleton count={3} className="md:grid-cols-1" /> : error ? <EmptyState title="دریافت سفارش‌ها انجام نشد" description="کمی بعد دوباره تلاش کنید." action={<button onClick={() => refetch()} className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white">تلاش دوباره</button>} /> : orders.length ? <div className="space-y-3">{orders.map((order) => <Link key={order.id} href={`/orders/${order.id}`} className="group block rounded-store border border-line bg-white p-5 shadow-sm transition hover:border-primary-300 hover:shadow-card"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs text-ink-muted">سفارش</p><h2 className="mt-1 font-black text-ink" dir="ltr">#{order.order_number || order.id}</h2><p className="mt-2 text-xs text-ink-muted">{new Date(order.created_at).toLocaleDateString('fa-IR')}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${styles[order.status] || 'bg-stone-100 text-stone-700'}`}>{labels[order.status] || order.status}</span></div><div className="mt-5 flex items-end justify-between border-t border-line pt-4"><div><p className="text-[11px] text-ink-muted">{(order.items_count || 0).toLocaleString('fa-IR')} کالا</p><p className="mt-1 font-black text-ink">{formatPrice(order.total_amount ?? order.total ?? 0)}</p></div><span className="flex items-center gap-1 text-xs font-bold text-primary-700">جزئیات <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" /></span></div></Link>)}</div> : <EmptyState icon={<Package className="h-6 w-6" />} title="هنوز سفارشی ندارید" description="پس از اولین خرید، وضعیت سفارش از همین صفحه قابل پیگیری است." action={<Link href="/products" className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">مشاهده محصولات</Link>} />}</AccountShell>
}
