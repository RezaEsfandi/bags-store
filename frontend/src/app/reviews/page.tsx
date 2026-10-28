'use client'

import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquareText, Trash2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import AccountShell from '@/components/store/AccountShell'
import { EmptyState, LoadingSkeleton, RatingDisplay } from '@/components/store/StorePrimitives'
import { reviewAPI } from '@/lib/api/endpoints'
import { useAuthStore } from '@/store/authStore'

export default function ReviewsPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const queryClient = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['my-reviews'], queryFn: async () => (await reviewAPI.myReviews()).data, enabled: isAuthenticated })
  const reviews = data?.results || data || []
  const remove = useMutation({ mutationFn: (id: number) => reviewAPI.remove(id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-reviews'] }); toast.success('نظر حذف شد') }, onError: () => toast.error('حذف نظر انجام نشد') })
  return <AccountShell title="نظرهای من" description="تجربه‌های ثبت‌شده برای خریدهای تحویل‌شده را اینجا ببینید.">{isLoading ? <LoadingSkeleton count={2} className="md:grid-cols-1" /> : isError ? <EmptyState icon={<MessageSquareText className="h-6 w-6" />} title="دریافت نظرها انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">تلاش دوباره</button>} /> : reviews.length ? <div className="space-y-4">{reviews.map((review: any) => <article key={review.id} className="rounded-store border border-line bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><Link href={`/products/${review.product_slug}`} className="font-black text-ink hover:text-primary-700">{review.product_name}</Link><RatingDisplay rating={review.rating} className="mt-2" /></div><button type="button" onClick={() => remove.mutate(review.id)} disabled={remove.isPending} aria-label={`حذف نظر ${review.product_name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600"><Trash2 className="h-4 w-4" /></button></div>{review.title && <h2 className="mt-4 font-black text-ink">{review.title}</h2>}<p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-ink-muted">{review.comment}</p><p className="mt-3 text-[10px] text-ink-muted">{review.is_verified_purchase ? 'خرید تأییدشده' : 'نظر کاربر'} · {new Date(review.created_at).toLocaleDateString('fa-IR')}</p></article>)}</div> : <EmptyState icon={<MessageSquareText className="h-6 w-6" />} title="هنوز نظری ثبت نکرده‌اید" description="پس از تحویل سفارش می‌توانید تجربه‌تان را با خانواده‌های دیگر به اشتراک بگذارید." action={<Link href="/orders" className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">مشاهده سفارش‌ها</Link>} />}</AccountShell>
}
