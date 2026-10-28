'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPin, MessageSquareText, Package } from 'lucide-react'
import { toast } from 'react-hot-toast'
import AccountShell from '@/components/store/AccountShell'
import { FormCard, FormField, SubmitButton } from '@/components/store/FormPrimitives'
import { EmptyState } from '@/components/store/StorePrimitives'
import { addressAPI, authAPI, orderAPI, reviewAPI } from '@/lib/api/endpoints'
import { useAuthStore } from '@/store/authStore'

export default function ProfilePage() {
  const { isAuthenticated, user, updateUser } = useAuthStore()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ full_name: '', email: '' })
  const { data: profile, isError: profileError, refetch: refetchProfile } = useQuery({ queryKey: ['profile', user?.id], queryFn: async () => (await authAPI.getProfile()).data, enabled: isAuthenticated })
  const { data: ordersData } = useQuery({ queryKey: ['orders', user?.id], queryFn: async () => (await orderAPI.list()).data, enabled: isAuthenticated })
  const { data: addressesData } = useQuery({ queryKey: ['addresses', user?.id], queryFn: async () => (await addressAPI.list()).data, enabled: isAuthenticated })
  const { data: reviewsData } = useQuery({ queryKey: ['my-reviews', user?.id], queryFn: async () => (await reviewAPI.myReviews()).data, enabled: isAuthenticated })

  useEffect(() => { setForm({ full_name: profile?.full_name || '', email: profile?.email || '' }) }, [profile, user?.id])

  const update = useMutation({
    mutationFn: () => authAPI.updateProfile(form),
    onSuccess: (response) => { if (useAuthStore.getState().user?.id !== response.data.id) return; updateUser(response.data); queryClient.invalidateQueries({ queryKey: ['profile'] }); toast.success('اطلاعات حساب ذخیره شد') },
    onError: () => toast.error('ذخیره اطلاعات انجام نشد'),
  })
  const count = (data: any) => (data?.results || data || []).length

  if (profileError) return <AccountShell title="حساب من" description="اطلاعات تماس و خلاصه فعالیت‌های شما در لیلا."><EmptyState title="دریافت اطلاعات حساب انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetchProfile()} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">تلاش دوباره</button>} /></AccountShell>

  return <AccountShell title="حساب من" description="اطلاعات تماس و خلاصه فعالیت‌های شما در لیلا."><div className="space-y-6"><FormCard title="اطلاعات کاربری" description="شماره موبایل شناسه ورود شماست و از این بخش قابل تغییر نیست."><form onSubmit={(event) => { event.preventDefault(); update.mutate() }} className="grid gap-4 sm:grid-cols-2"><FormField label="شماره موبایل" value={profile?.mobile || user?.mobile || ''} disabled dir="ltr" /><FormField label="نام و نام خانوادگی" value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /><FormField label="ایمیل" type="email" dir="ltr" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} wrapperClassName="sm:col-span-2" /><SubmitButton pending={update.isPending} className="sm:col-span-2 sm:w-fit">{update.isPending ? 'در حال ذخیره…' : 'ذخیره تغییرات'}</SubmitButton></form></FormCard><div className="grid gap-3 sm:grid-cols-3"><Stat href="/orders" icon={<Package className="h-5 w-5" />} value={count(ordersData)} label="سفارش" /><Stat href="/addresses" icon={<MapPin className="h-5 w-5" />} value={count(addressesData)} label="آدرس" /><Stat href="/reviews" icon={<MessageSquareText className="h-5 w-5" />} value={count(reviewsData)} label="نظر" /></div></div></AccountShell>
}

function Stat({ href, icon, value, label }: { href: string; icon: React.ReactNode; value: number; label: string }) {
  return <Link href={href} className="flex items-center gap-4 rounded-store border border-line bg-cream-100 p-5 transition hover:border-primary-300"><span className="grid h-11 w-11 place-items-center rounded-full bg-white text-primary-700 shadow-sm">{icon}</span><span><strong className="block text-2xl font-black text-ink">{value.toLocaleString('fa-IR')}</strong><span className="text-xs text-ink-muted">{label}</span></span></Link>
}
