'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Heart, LogOut, MapPin, MessageSquareText, Package, UserRound } from 'lucide-react'
import { Breadcrumbs } from '@/components/store/StorePrimitives'
import { useAuthStore } from '@/store/authStore'
import { useAuth } from '@/hooks/useAuth'

const navigation = [
  { href: '/profile', label: 'اطلاعات حساب', icon: UserRound },
  { href: '/orders', label: 'سفارش‌ها', icon: Package },
  { href: '/addresses', label: 'آدرس‌ها', icon: MapPin },
  { href: '/reviews', label: 'نظرهای من', icon: MessageSquareText },
  { href: '/wishlist', label: 'علاقه‌مندی‌ها', icon: Heart },
]

export default function AccountShell({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const { logout, isLoading } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (mounted && !isAuthenticated) router.replace(`/auth/login?redirect=${encodeURIComponent(pathname)}`)
  }, [isAuthenticated, mounted, pathname, router])

  if (!mounted || !isAuthenticated) return <div className="mx-auto my-12 h-80 max-w-[1180px] animate-pulse rounded-store bg-cream-100" aria-label="در حال بارگذاری حساب کاربری" />

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'حساب کاربری', href: '/profile' }, { label: title }]} className="mb-4" />
      <header className="rounded-store border border-line bg-cream-100 px-5 py-6 shadow-sm md:px-8">
        <p className="text-xs font-bold text-primary-700">سلام {user?.full_name || 'همراه لیلا'}</p>
        <h1 className="mt-2 text-3xl font-black text-ink md:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm leading-7 text-ink-muted">{description}</p>}
      </header>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label="بخش‌های حساب کاربری" className="flex gap-2 overflow-x-auto rounded-store border border-line bg-white p-2 shadow-sm lg:sticky lg:top-40 lg:flex-col">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href === '/orders' && pathname.startsWith('/orders/')) || (href === '/reviews' && pathname.startsWith('/reviews/'))
            return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold transition ${active ? 'bg-primary-600 text-white' : 'text-ink-muted hover:bg-cream-100 hover:text-ink'}`}><Icon className="h-4 w-4" />{label}</Link>
          })}
          <button type="button" disabled={isLoading} onClick={() => { void logout() }} className="flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-ink-muted transition hover:bg-cream-100 disabled:opacity-50"><LogOut className="h-4 w-4" />خروج از حساب</button>
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  )
}
