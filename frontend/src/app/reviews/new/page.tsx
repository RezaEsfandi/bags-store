'use client'

import { Suspense, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { MessageSquarePlus } from 'lucide-react'
import { toast } from 'react-hot-toast'
import AccountShell from '@/components/store/AccountShell'
import { FormCard, FormField, SubmitButton, TextAreaField } from '@/components/store/FormPrimitives'
import { EmptyState } from '@/components/store/StorePrimitives'
import { orderAPI, reviewAPI } from '@/lib/api/endpoints'
import { useAuthStore } from '@/store/authStore'

function NewReviewContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const orderId = Number(searchParams.get('order') || 0)
  const [productId, setProductId] = useState<number | ''>('')
  const [rating, setRating] = useState(5)
  const [qualityRating, setQualityRating] = useState(5)
  const [valueRating, setValueRating] = useState(5)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<File[]>([])
  const { data: order, isLoading, isError, refetch } = useQuery({ queryKey: ['review-order', orderId], queryFn: async () => (await orderAPI.get(orderId)).data, enabled: isAuthenticated && orderId > 0 })
  const products = useMemo(() => { const seen = new Set<number>(); return (order?.items || []).filter((item: any) => { if (seen.has(item.product_id)) return false; seen.add(item.product_id); return true }) }, [order])
  const create = useMutation({ mutationFn: async () => { const form = new FormData(); form.append('product', String(productId)); form.append('rating', String(rating)); form.append('quality_rating', String(qualityRating)); form.append('value_rating', String(valueRating)); form.append('title', title.trim()); form.append('comment', comment.trim()); images.forEach((image) => form.append('images', image)); return reviewAPI.create(form) }, onSuccess: () => { toast.success('نظر ثبت شد و پس از تأیید نمایش داده می‌شود'); router.push('/reviews') }, onError: (error: any) => toast.error(error.response?.data?.non_field_errors?.[0] || error.response?.data?.detail || 'ثبت نظر انجام نشد') })
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (!productId || !title.trim() || !comment.trim()) { toast.error('محصول، عنوان و متن نظر را کامل کنید'); return } create.mutate() }

  return <AccountShell title="ثبت نظر" description="تجربه واقعی شما به خانواده‌های دیگر برای انتخاب بهتر کمک می‌کند.">{!orderId ? <EmptyState icon={<MessageSquarePlus className="h-6 w-6" />} title="سفارشی انتخاب نشده" description="از صفحه سفارش تحویل‌شده، گزینه ثبت نظر را انتخاب کنید." /> : isLoading ? <div className="h-64 animate-pulse rounded-store bg-cream-100" /> : isError ? <EmptyState icon={<MessageSquarePlus className="h-6 w-6" />} title="دریافت سفارش انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">تلاش دوباره</button>} /> : !order || order.status !== 'delivered' ? <EmptyState title="امکان ثبت نظر وجود ندارد" description="ثبت نظر فقط برای سفارش تحویل‌شده فعال می‌شود." /> : <FormCard title="تجربه شما از محصول"><form onSubmit={submit} className="space-y-5"><label htmlFor="review-product" className="block text-xs font-bold text-ink-soft">محصول<select id="review-product" required value={productId} onChange={(event) => setProductId(event.target.value ? Number(event.target.value) : '')} className="mt-2 w-full rounded-xl border border-line bg-cream-50 px-3 py-3 text-sm text-ink outline-none focus:border-primary-500"><option value="">انتخاب محصول</option>{products.map((item: any) => <option key={item.product_id} value={item.product_id}>{item.product_name}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-3"><StarPicker label="امتیاز کلی" value={rating} onChange={setRating} /><StarPicker label="کیفیت" value={qualityRating} onChange={setQualityRating} /><StarPicker label="ارزش خرید" value={valueRating} onChange={setValueRating} /></div><FormField label="عنوان نظر" required maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} /><TextAreaField label="متن نظر" required rows={5} value={comment} onChange={(event) => setComment(event.target.value)} /><label className="block text-xs font-bold text-ink-soft">تصاویر (اختیاری)<input type="file" accept="image/*" multiple onChange={(event) => setImages(Array.from(event.target.files || []))} className="mt-2 block w-full rounded-xl border border-dashed border-line bg-cream-50 p-4 text-xs font-normal text-ink-muted" /></label><SubmitButton pending={create.isPending} className="w-full">{create.isPending ? 'در حال ثبت…' : 'ثبت نظر'}</SubmitButton></form></FormCard>}</AccountShell>
}

function StarPicker({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <fieldset><legend className="text-xs font-bold text-ink-soft">{label}</legend><div className="mt-2 flex gap-1" dir="ltr">{[1, 2, 3, 4, 5].map((score) => <button key={score} type="button" aria-label={`${label}: ${score} ستاره`} onClick={() => onChange(score)} className={`text-2xl ${score <= value ? 'text-amber-400' : 'text-stone-300'}`}>★</button>)}</div></fieldset>
}

export default function NewReviewPage() {
  return <Suspense fallback={<div className="mx-auto my-12 h-80 max-w-[1180px] animate-pulse rounded-store bg-cream-100" />}><NewReviewContent /></Suspense>
}
