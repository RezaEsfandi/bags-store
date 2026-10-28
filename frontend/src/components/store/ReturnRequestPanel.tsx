'use client'

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import apiClient from '@/lib/api/client'

const labels: Record<string, string> = { requested: 'در انتظار بررسی', approved: 'تأیید شده؛ برای هماهنگی ارسال با فروشگاه تماس بگیرید', rejected: 'رد شده', received: 'کالا دریافت شد؛ در انتظار بازپرداخت', refunded: 'بازپرداخت ثبت شد' }

export default function ReturnRequestPanel({ orderId, status, userId }: { orderId: number; status: string; userId?: number }) {
  const [reason, setReason] = useState('')
  const url = `/orders/${orderId}/return-request/`
  const query = useQuery({ queryKey: ['return-request', orderId, userId], queryFn: async () => (await apiClient.get(url)).data })
  const submit = useMutation({ mutationFn: () => apiClient.post(url, { reason }), onSuccess: () => { setReason(''); void query.refetch() } })
  if (query.isPending) return <p role="status" className="p-5 text-sm">در حال بررسی درخواست مرجوعی…</p>
  if (query.isError) return <div className="rounded-store border border-line bg-white p-5"><p role="alert">دریافت وضعیت مرجوعی انجام نشد.</p><button type="button" onClick={() => void query.refetch()}>تلاش دوباره</button></div>
  const item = query.data
  if (!item && !['paid', 'processing', 'shipped', 'delivered'].includes(status)) return null
  return <section className="rounded-store border border-line bg-white p-5 shadow-sm">
    <h2 className="text-xl font-black text-ink">مرجوعی و بازپرداخت</h2>
    {item ? <div className="mt-3 space-y-2 text-sm leading-7"><p>{labels[item.status] || item.status}</p><p>دلیل: {item.reason}</p>{item.review_note && <p>پاسخ فروشگاه: {item.review_note}</p>}{item.refunded_at && <p>مبلغ ثبت‌شده: {Number(item.refund_amount).toLocaleString('fa-IR')} تومان؛ شماره پیگیری: {item.refund_reference}</p>}</div> : <form className="mt-3 space-y-3" onSubmit={event => { event.preventDefault(); submit.mutate() }}>
      <p className="text-sm leading-7 text-ink-muted">این درخواست برای مرجوع کردن تمام کالاهای سفارش است. پس از تأیید فروشگاه، ارسال کالا هماهنگ می‌شود.</p>
      <label className="block text-sm font-bold">دلیل مرجوعی<textarea required maxLength={2000} value={reason} onChange={event => setReason(event.target.value)} className="mt-2 block w-full rounded-xl border border-line p-3" /></label>
      {submit.isError && <p role="alert" className="text-sm text-red-700">ثبت درخواست انجام نشد. پرداخت سفارش و متن دلیل را بررسی و دوباره تلاش کنید.</p>}
      <button disabled={submit.isPending || !reason.trim()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{submit.isPending ? 'در حال ثبت…' : 'ثبت درخواست مرجوعی'}</button>
    </form>}
  </section>
}
