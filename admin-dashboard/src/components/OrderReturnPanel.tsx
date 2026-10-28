import { useEffect, useState } from 'react'
import { apiClient } from '../utils/api'

interface ReturnRecord {
  id: number; status: string; reason: string; review_note: string; restocked: boolean
  refund_amount: string | null; refund_reference: string; refund_note: string
}
const labels: Record<string, string> = { requested: 'در انتظار بررسی', approved: 'تأیید شده', rejected: 'رد شده', received: 'کالا دریافت شده', refunded: 'بازپرداخت ثبت شده' }

export default function OrderReturnPanel({ orderId, total, onUpdated }: { orderId: number; total: number; onUpdated: () => Promise<void> }) {
  const [item, setItem] = useState<ReturnRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [restock, setRestock] = useState(false)
  const load = async () => {
    try {
      const { data } = await apiClient.get('/admin/returns/', { params: { order: orderId } })
      setItem((data.results || data)[0] || null)
      setError('')
    } catch { setError('دریافت درخواست مرجوعی انجام نشد.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [orderId])
  const act = async (action: string, payload: object) => {
    if (!item) return
    setBusy(true); setError('')
    try {
      const { data } = await apiClient.post(`/admin/returns/${item.id}/${action}/`, payload)
      setItem(data); setNote(''); setReference(''); setConfirmed(false); setRestock(false)
      await onUpdated()
    } catch { setError('عملیات انجام نشد. وضعیت درخواست و اطلاعات الزامی را بررسی کنید.') }
    finally { setBusy(false) }
  }
  return <section className="dashboard-card mb-6 space-y-3">
    <h2 className="font-bold text-lg">مرجوعی و بازپرداخت</h2>
    {loading ? <p role="status">در حال بارگذاری…</p> : error ? <p role="alert" className="text-red-700">{error} <button type="button" onClick={() => void load()}>بارگذاری دوباره</button></p> : !item ? <p>درخواست مرجوعی ثبت نشده است.</p> : null}
    {item && <><p>وضعیت: {labels[item.status]}</p><p className="whitespace-pre-wrap">دلیل مشتری: {item.reason}</p>{item.review_note && <p>پاسخ: {item.review_note}</p>}
      {['requested', 'received'].includes(item.status) && <label className="block">{item.status === 'received' ? 'توضیح بازپرداخت انجام‌شده' : 'توضیح بررسی'}<textarea maxLength={2000} value={note} onChange={event => setNote(event.target.value)} className="block w-full rounded-lg border p-2" /></label>}
      {item.status === 'requested' && <div className="flex gap-3"><button disabled={busy} onClick={() => void act('review', { decision: 'approved', note })} className="btn-primary">تأیید درخواست</button><button disabled={busy || !note.trim()} onClick={() => void act('review', { decision: 'rejected', note })} className="btn-secondary">رد درخواست</button></div>}
      {item.status === 'approved' && <><label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />تمام کالاهای مرجوعی را دریافت کرده‌ام.</label><label className="flex gap-2"><input type="checkbox" checked={restock} onChange={event => setRestock(event.target.checked)} />کالاها سالم و قابل فروش‌اند؛ به موجودی برگردند.</label><p className="text-sm text-gray-600">کالای معیوب را به موجودی قابل فروش برنگردانید؛ ثبت بازپرداخت پس از دریافت آن امکان‌پذیر است.</p><button disabled={busy || !confirmed} onClick={() => void act('receive', { confirmed: true, restock })} className="btn-primary">ثبت دریافت کالا</button></>}
      {['received', 'refunded'].includes(item.status) && <p>{item.restocked ? 'کالاها یک‌بار به موجودی برگشته‌اند.' : 'دریافت بدون افزایش موجودی قابل فروش ثبت شده است.'}</p>}
      {item.status === 'received' && <><p className="text-sm text-amber-800">ابتدا مبلغ کامل {Number(total).toLocaleString('fa-IR')} تومان را خارج از این سامانه بازپرداخت کنید. این دکمه فقط مدرک پرداخت انجام‌شده را ثبت می‌کند و انتقال بانکی انجام نمی‌دهد.</p><label className="block">شماره پیگیری بازپرداخت<input maxLength={255} value={reference} onChange={event => setReference(event.target.value)} className="block w-full rounded-lg border p-2" /></label><button disabled={busy || !note.trim() || !reference.trim()} onClick={() => void act('record-refund', { amount: total, reference, note })} className="btn-primary">ثبت بازپرداخت انجام‌شده</button></>}
      {item.status === 'refunded' && <p>بازپرداخت: {Number(item.refund_amount).toLocaleString('fa-IR')} تومان؛ پیگیری: {item.refund_reference}<br />{item.refund_note}</p>}
    </>}
  </section>
}
