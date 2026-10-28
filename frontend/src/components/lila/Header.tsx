'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  Heart,
  Search,
  ShoppingBag,
  Menu,
  ChevronDown,
  ArrowUpLeft,
  UserRound,
} from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { cartTotals } from '@/lib/lila/commerce'
import { useLilaStore } from '@/store/lila-store'
import { Dialog } from '@/components/ui/dialog'
import { Brand } from './Brand'
import { useAuthStore } from '@/store/authStore'
import { useCatalog } from './CatalogProvider'

const links = [
  ['خانه', '/'],
  ['فروشگاه', '/shop'],
  ['جدیدها', '/shop?collection=new'],
  ['تخفیف‌ها', '/shop?collection=sale'],
]
export function Header() {
  return <Suspense fallback={<HeaderContent />}><HeaderWithCollection /></Suspense>
}

function HeaderWithCollection() {
  const params = useSearchParams()
  return <HeaderContent collection={params.get('collection')} />
}

function HeaderContent({ collection = null }: { collection?: string | null }) {
  const {announcement}=useStorefrontContent()
  const pathname = usePathname(),
    [mobile, setMobile] = useState(false)
  const isActive = (href: string) => {
    const [path, query] = href.split('?')
    const expectedCollection = new URLSearchParams(query).get('collection')
    if (expectedCollection) return pathname === path && collection === expectedCollection
    if (path === '/shop') return (pathname.startsWith('/shop') || pathname.startsWith('/category/') || pathname.startsWith('/products')) && !['new', 'sale'].includes(collection || '')
    return pathname === path
  }
  const { cart, wishlist, setCartOpen, setSearchOpen } = useLilaStore()
  const products = useLilaStore(state => state.products)
  const { categories } = useCatalog()
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const accountHref = mounted && isAuthenticated ? '/profile' : '/auth/login'
  const accountLabel = mounted && isAuthenticated ? 'حساب من' : 'ورود / ثبت‌نام'
  const { count } = cartTotals(cart, products)
  return (
    <header className="lila-header">
      {announcement.enabled&&<div className="announcement">{announcement.href?<Link href={announcement.href}>{announcement.text}</Link>:announcement.text}</div>}
      <div className="header-inner container-lila">
        <button
          className="icon-button mobile-only"
          aria-label="باز کردن منو"
          onClick={() => setMobile(true)}
        >
          <Menu size={23} />
        </button>
        <Brand />
        <nav className="desktop-navigation" aria-label="منوی اصلی">
          {links.slice(0, 3).map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className={isActive(href) ? 'active' : ''}
              aria-current={isActive(href) ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
          <div className="nav-categories">
            <button type="button">
              دسته‌بندی‌ها <ChevronDown size={13} />
            </button>
            <div className="category-dropdown">
              {categories.map((c) => (
                <Link key={c.id} href={`/category/${c.id}`}>
                  {c.name}
                  <ArrowUpLeft size={14} />
                </Link>
              ))}
            </div>
          </div>
          <Link href={links[3][1]} className={isActive(links[3][1]) ? 'active' : ''} aria-current={isActive(links[3][1]) ? 'page' : undefined}>{links[3][0]}</Link>
        </nav>
        <div className="header-actions">
          <Link href={accountHref} className="icon-button" aria-label={accountLabel} title={accountLabel}>
            <UserRound size={21} />
          </Link>
          <button
            className="icon-button"
            aria-label="جستجو"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={21} />
          </button>
          <Link
            href="/wishlist"
            className="icon-button header-wishlist"
            aria-label="علاقه‌مندی‌ها"
          >
            <Heart size={21} />
            {wishlist.length > 0 && (
              <span className="count-badge">
                {wishlist.length.toLocaleString('fa-IR')}
              </span>
            )}
          </Link>
          <button
            className="icon-button"
            aria-label="باز کردن سبد خرید"
            id="lila-cart-trigger"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={21} />
            {count > 0 && (
              <span className="count-badge">
                {count.toLocaleString('fa-IR')}
              </span>
            )}
          </button>
        </div>
      </div>
      <Dialog
        open={mobile}
        onOpenChange={setMobile}
        title="دنیای لیلا"
        drawer
        className="mobile-navigation"
      >
        <nav aria-label="منوی موبایل">
          <Link href={accountHref} onClick={() => setMobile(false)}>
            {accountLabel}<UserRound size={18} />
          </Link>
          {mounted && isAuthenticated && <>
            <Link href="/orders" onClick={() => setMobile(false)}>سفارش‌های من</Link>
            <Link href="/addresses" onClick={() => setMobile(false)}>آدرس‌های من</Link>
          </>}
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={isActive(href) ? 'active' : ''} aria-current={isActive(href) ? 'page' : undefined} onClick={() => setMobile(false)}>
              {label}
              <ArrowUpLeft size={17} />
            </Link>
          ))}
          <p>کیفت رو پیدا کن</p>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.id}`}
              onClick={() => setMobile(false)}
            >
              {c.name}
            </Link>
          ))}
          <Link href="/wishlist" onClick={() => setMobile(false)}>
            علاقه‌مندی‌ها <Heart size={18} />
          </Link>
          <Link href="/about" onClick={() => setMobile(false)}>
            داستان لیلا
          </Link>
        </nav>
      </Dialog>
    </header>
  )
}
