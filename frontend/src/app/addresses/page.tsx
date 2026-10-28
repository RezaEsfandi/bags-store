'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import AccountShell from '@/components/store/AccountShell'
import { FormCard, FormField, SubmitButton, TextAreaField } from '@/components/store/FormPrimitives'
import { EmptyState, LoadingSkeleton } from '@/components/store/StorePrimitives'
import { addressAPI } from '@/lib/api/endpoints'
import { useAuthStore } from '@/store/authStore'
import { normalizeAuthDigits } from '@/lib/api/auth'

type Address = { id: number; title: string; full_name: string; mobile: string; province: string; city: string; address: string; postal_code: string; is_default: boolean }
type AddressForm = Omit<Address, 'id'>
const emptyForm: AddressForm = { title: '', full_name: '', mobile: '', province: '', city: '', address: '', postal_code: '', is_default: false }

export default function AddressesPage() {
  const { isAuthenticated, user } = useAuthStore()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<AddressForm>(emptyForm)
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['addresses', user?.id], queryFn: async () => (await addressAPI.list()).data, enabled: isAuthenticated })
  const addresses: Address[] = data?.results || data || []
  const reset = () => { setForm(emptyForm); setEditingId(null); setShowForm(false) }
  const save = useMutation({ mutationFn: () => editingId ? addressAPI.update(editingId, form) : addressAPI.create(form), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses'] }); reset(); toast.success('آدرس ذخیره شد') }, onError: () => toast.error('ذخیره آدرس انجام نشد') })
  const remove = useMutation({ mutationFn: (id: number) => addressAPI.delete(id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses'] }); toast.success('آدرس حذف شد') }, onError: () => toast.error('حذف آدرس انجام نشد') })
  useEffect(() => { setForm(emptyForm); setEditingId(null); setShowForm(false) }, [user?.id])
  const edit = (address: Address) => { const { id, ...values } = address; setEditingId(id); setForm(values); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return <AccountShell title="آدرس‌های من" description="آدرس‌های تحویل را برای ثبت سریع‌تر سفارش نگه‌داری و ویرایش کنید."><div className="space-y-5"><div className="flex justify-end"><button type="button" onClick={() => { reset(); setShowForm(true) }} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white"><Plus className="h-4 w-4" />افزودن آدرس</button></div>{showForm && <FormCard title={editingId ? 'ویرایش آدرس' : 'آدرس تازه'}><form onSubmit={(event) => { event.preventDefault(); save.mutate() }} className="grid gap-4 sm:grid-cols-2"><FormField label="عنوان آدرس" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="خانه یا محل کار" /><FormField label="نام گیرنده" required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /><FormField label="شماره موبایل" required dir="ltr" value={form.mobile} onChange={(event) => setForm({ ...form, mobile: normalizeAuthDigits(event.target.value).replace(/\D/g, '').slice(0, 11) })} /><FormField label="استان" required value={form.province} onChange={(event) => setForm({ ...form, province: event.target.value })} /><FormField label="شهر" required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /><FormField label="کد پستی" required dir="ltr" maxLength={10} value={form.postal_code} onChange={(event) => setForm({ ...form, postal_code: normalizeAuthDigits(event.target.value).replace(/\D/g, '').slice(0, 10) })} /><TextAreaField label="آدرس کامل" required rows={3} wrapperClassName="sm:col-span-2" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /><label className="flex items-center gap-2 text-xs text-ink-muted"><input type="checkbox" checked={form.is_default} onChange={(event) => setForm({ ...form, is_default: event.target.checked })} className="accent-primary-600" />آدرس پیش‌فرض باشد</label><div className="flex gap-2 sm:justify-end"><button type="button" onClick={reset} className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-ink-muted">انصراف</button><SubmitButton pending={save.isPending}>ذخیره آدرس</SubmitButton></div></form></FormCard>}{isLoading ? <LoadingSkeleton count={2} className="md:grid-cols-2" /> : isError ? <EmptyState icon={<MapPin className="h-6 w-6" />} title="دریافت آدرس‌ها انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">تلاش دوباره</button>} /> : addresses.length ? <div className="grid gap-4 md:grid-cols-2">{addresses.map((address) => <article key={address.id} className="rounded-store border border-line bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary-700" /><h2 className="font-black text-ink">{address.title || 'آدرس'}</h2></div>{address.is_default && <span className="rounded-full bg-secondary-100 px-2 py-1 text-[10px] font-bold text-secondary-800">پیش‌فرض</span>}</div><p className="mt-4 text-sm font-bold text-ink">{address.full_name} · {address.mobile}</p><p className="mt-2 text-xs leading-7 text-ink-muted">{address.province}، {address.city}<br />{address.address}<br />کد پستی: {address.postal_code}</p><div className="mt-4 flex gap-2 border-t border-line pt-3"><button type="button" onClick={() => edit(address)} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-primary-700"><Pencil className="h-3.5 w-3.5" />ویرایش</button><button type="button" onClick={() => { if (window.confirm('این آدرس حذف شود؟')) remove.mutate(address.id) }} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-red-600"><Trash2 className="h-3.5 w-3.5" />حذف</button></div></article>)}</div> : <EmptyState icon={<MapPin className="h-6 w-6" />} title="هنوز آدرسی ثبت نشده" description="برای تحویل سفارش، نخستین آدرس خود را اضافه کنید." />}</div></AccountShell>
}
