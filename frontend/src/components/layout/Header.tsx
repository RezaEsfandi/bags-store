'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import apiClient from '@/lib/api/client'
import { useRouter } from 'next/navigation'
import {
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import BrandLogo from '@/components/store/BrandLogo'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import type { StorefrontContent } from '@/lib/storefront-content'
import { isPublishedStorefrontLink } from '@/lib/storefront-content'
import { getAuthToken } from '@/lib/api/auth'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'
import { useHydrated } from '@/lib/use-hydrated'

function SearchBox({ id, onNavigate, className = '' }: { id: string; onNavigate?: () => void; className?: string }) {
  const router = useRouter()
  const hydrated = useHydrated()
  const [query, setQuery] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = query.trim()
    router.push(normalized ? `/products?search=${encodeURIComponent(normalized)}` : '/products')
    onNavigate?.()
  }

  return (
    <form onSubmit={handleSubmit} role="search" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">جستجوی محصولات</label>
      <input
        id={id}
        disabled={!hydrated}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="جستجوی لباس، برند یا دسته..."
        className="h-11 w-full rounded-xl border border-line bg-white px-4 pl-11 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/10"
      />
      <button type="submit" disabled={!hydrated} aria-label="جستجو" className="absolute left-1 top-1 grid h-9 w-9 place-items-center rounded-lg text-primary-700 transition hover:bg-cream-100">
        <Search className="h-5 w-5" />
      </button>
    </form>
  )
}

export default function Header() {
  const content = useStorefrontContent()
  const { data: categoryData } = useQuery({ queryKey: ['navigation-categories'], queryFn: async () => {
    const categories: { name: string; slug: string }[] = []
    for (let page = 1; ; page++) {
      const { data } = await apiClient.get('/categories/', { params: { page, page_size: 100 } })
      categories.push(...(data.results || data))
      if (!data.next) return categories
    }
  }, enabled: content.navigation_auto_categories })
  const automaticItems: StorefrontContent['navigation'] = (categoryData || []).map(category => ({ label: category.name, href: `/products?categories=${encodeURIComponent(category.slug)}`, accent: false, enabled: true }))
  const navigation = content.navigation_auto_categories ? automaticItems : content.navigation.filter(item => item.enabled && isPublishedStorefrontLink(content, item.href))
  const { data: storeConfig } = useQuery({ queryKey: ['store-config'], queryFn: async () => (await apiClient.get('/auth/store-config/')).data, staleTime: 60000, retry: false })
  const { isAuthenticated, user, logout } = useAuthStore()
  const totalItems = useCartStore((state) => state.totalItems)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mounted = useHydrated()

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [mobileMenuOpen])

  const isLoggedIn = mounted && isAuthenticated && Boolean(getAuthToken())
  const cartCount = mounted ? totalItems : 0
  const closeMenu = () => setMobileMenuOpen(false)

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[#fffdf9]/95 text-ink shadow-[0_2px_16px_rgba(81,54,39,0.05)]">
      <div className="border-b border-line/70 bg-cream-200 text-[11px] text-ink-muted">
        <div className="mx-auto flex h-8 max-w-[1480px] items-center justify-center px-4 sm:justify-between lg:px-8">
          <span className="hidden sm:inline">{content.announcement.enabled && (content.announcement.href ? <Link href={content.announcement.href}>{content.announcement.text}</Link> : content.announcement.text)}</span>
          <span className="font-medium text-ink-soft">{storeConfig?.demo_mode ? 'نسخه نمایشی · کالاها و پرداخت تستی هستند' : storeConfig?.free_shipping_from ? `ارسال رایگان از ${Number(storeConfig.free_shipping_from).toLocaleString('fa-IR')} تومان در روش‌های منتخب` : 'شرایط و هزینه ارسال در مرحله ثبت سفارش'}</span>
          <div className="hidden max-w-sm items-center gap-4 overflow-x-auto whitespace-nowrap lg:flex">
            {content.service_navigation.filter(item => item.enabled && isPublishedStorefrontLink(content, item.href)).map((item, index) => <Link key={`${item.href}-${index}`} href={item.href} className="shrink-0 transition hover:text-primary-600">{item.label}</Link>)}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1480px] px-4 lg:px-8">
        <div className="grid h-[76px] grid-cols-[1fr_auto_1fr] items-center gap-3 md:h-[88px]">
          <div className="hidden max-w-sm lg:block"><SearchBox id="store-search-desktop" /></div>
          <button
            type="button"
            aria-label="باز کردن منوی موبایل"
            aria-expanded={mobileMenuOpen}
            disabled={!mounted}
            onClick={() => setMobileMenuOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-white text-primary-700 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <BrandLogo className="justify-self-center" />

          <div className="flex items-center justify-self-end gap-1 sm:gap-2">
            <Link href="/wishlist" aria-label="علاقه‌مندی‌ها" className="hidden h-10 w-10 place-items-center rounded-lg text-primary-700 transition hover:bg-cream-100 sm:grid">
              <Heart className="h-5 w-5" />
            </Link>
            <Link
              href="/cart"
              aria-label={`سبد خرید، ${cartCount.toLocaleString('fa-IR')} کالا`}
              className="relative grid h-10 w-10 place-items-center rounded-lg text-primary-700 transition hover:bg-cream-100"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && <span className="absolute -left-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">{cartCount.toLocaleString('fa-IR')}</span>}
            </Link>

            {mounted && (
              <div className="group relative hidden sm:block">
                {isLoggedIn ? (
                  <>
                    <button type="button" className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-primary-700 transition hover:bg-cream-100" aria-label="منوی حساب کاربری">
                      <User className="h-5 w-5" />
                      <span className="hidden max-w-28 truncate text-xs font-bold xl:inline">{user?.full_name || user?.mobile}</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <div className="invisible absolute left-0 top-full z-50 w-56 translate-y-2 rounded-store border border-line bg-white p-2 opacity-0 shadow-soft transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                      <div className="border-b border-line px-3 py-2"><p className="text-sm font-bold">{user?.full_name || 'کاربر فروشگاه'}</p><p className="mt-1 text-xs text-ink-muted" dir="ltr">{user?.mobile}</p></div>
                      <AccountLink href="/profile" icon={<User className="h-4 w-4" />}>پروفایل من</AccountLink>
                      <AccountLink href="/orders" icon={<Package className="h-4 w-4" />}>سفارش‌های من</AccountLink>
                      <AccountLink href="/addresses" icon={<MapPin className="h-4 w-4" />}>آدرس‌های من</AccountLink>
                      <button type="button" onClick={logout} className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-line px-3 py-2.5 text-right text-sm text-red-700 transition hover:bg-red-50"><LogOut className="h-4 w-4" />خروج از حساب</button>
                    </div>
                  </>
                ) : (
                  <Link href="/auth/login" aria-label="ورود یا ثبت‌نام" className="grid h-10 w-10 place-items-center rounded-lg text-primary-700 transition hover:bg-cream-100">
                    <User className="h-5 w-5" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <nav aria-label="دسته‌بندی محصولات" className="hidden border-t border-line/80 bg-white/70 lg:block">
        <div className="mx-auto flex h-11 max-w-[1120px] items-center gap-8 overflow-x-auto px-6">
          {navigation.map((item) => (
            <Link key={item.label} href={item.href} className={`relative flex h-full items-center whitespace-nowrap text-sm font-bold transition after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-center after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100 ${item.accent ? 'text-red-600' : 'text-ink-soft hover:text-primary-600'}`}>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button type="button" className="absolute inset-0 bg-ink/25" aria-label="بستن منوی موبایل" onClick={closeMenu} />
          <aside role="dialog" aria-modal="true" aria-label="منوی موبایل" className="absolute inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col bg-cream-50 p-5 shadow-soft">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <BrandLogo compact />
              <button type="button" aria-label="بستن منوی موبایل" onClick={closeMenu} className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-white text-primary-700"><X className="h-5 w-5" /></button>
            </div>
            <SearchBox id="store-search-mobile" onNavigate={closeMenu} className="mt-5" />
            <nav aria-label="دسته‌بندی‌های موبایل" className="mt-4 min-h-0 flex-1 overflow-y-auto">
              {navigation.map((item) => (
                <Link key={item.label} href={item.href} onClick={closeMenu} className={`flex items-center justify-between border-b border-line/70 px-1 py-3.5 text-sm font-bold ${item.accent ? 'text-red-600' : 'text-ink-soft'}`}>
                  {item.label}<span aria-hidden="true">←</span>
                </Link>
              ))}
            </nav>
            <div className="grid grid-cols-2 gap-2 border-t border-line pt-4">
              <Link href="/wishlist" onClick={closeMenu} className="flex items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-xs font-bold"><Heart className="h-4 w-4" />علاقه‌مندی‌ها</Link>
              <Link href={isLoggedIn ? '/profile' : '/auth/login'} onClick={closeMenu} className="flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 py-2.5 text-xs font-bold text-white"><User className="h-4 w-4" />{isLoggedIn ? 'حساب من' : 'ورود'}</Link>
            </div>
          </aside>
        </div>
      )}
    </header>
  )
}

function AccountLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <Link href={href} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-ink-soft transition hover:bg-cream-100 hover:text-primary-700">{icon}{children}</Link>
}
