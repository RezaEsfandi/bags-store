import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, Minus, Plus, Star } from 'lucide-react'
import clsx from 'clsx'
import { formatPrice } from '@/lib/storefront'

export type BreadcrumbItem = { label: string; href?: string }

export function Breadcrumbs({ items, className = '' }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="مسیر صفحه" className={clsx('flex flex-wrap items-center gap-1.5 text-xs text-ink-muted', className)}>
      <Link href="/" className="transition hover:text-primary-600">خانه</Link>
      {items.map((item) => (
        <span key={`${item.label}-${item.href || ''}`} className="flex items-center gap-1.5">
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {item.href ? <Link href={item.href} className="transition hover:text-primary-600">{item.label}</Link> : <span aria-current="page">{item.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function SectionHeader({
  title,
  subtitle,
  action,
  align = 'center',
  className = '',
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  align?: 'center' | 'start'
  className?: string
}) {
  return (
    <div className={clsx('mb-7 flex gap-4', align === 'center' ? 'flex-col items-center text-center' : 'items-end justify-between', className)}>
      <div>
        <h2 className="text-2xl font-black text-ink md:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 text-sm leading-7 text-ink-muted md:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeroBanner({
  title,
  description,
  eyebrow,
  image,
  children,
  className = '',
  unoptimized = false,
}: {
  title: string
  description?: string
  eyebrow?: string
  image: string
  children?: ReactNode
  className?: string
  unoptimized?: boolean
}) {
  return (
    <section className={clsx('relative isolate overflow-hidden rounded-store border border-line bg-cream-100 shadow-card', className)}>
      {image && <Image src={image} unoptimized={unoptimized} alt="" fill priority className="-z-20 object-cover object-left" sizes="(min-width: 1280px) 1200px, 100vw" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#fffaf3]/95 via-[#fffaf3]/75 to-transparent" />
      <div className="flex min-h-48 max-w-2xl flex-col justify-center px-6 py-9 md:min-h-60 md:px-12">
        {eyebrow && <span className="mb-2 text-xs font-bold text-primary-600 md:text-sm">{eyebrow}</span>}
        <h1 className="text-3xl font-black leading-tight text-ink md:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-sm leading-7 text-ink-soft md:text-lg md:leading-8">{description}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </section>
  )
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-store border border-dashed border-line bg-cream-100 px-5 py-12 text-center">
      {icon && <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-primary-600 shadow-card">{icon}</div>}
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {description && <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingSkeleton({ count = 4, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={clsx('grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5', className)} aria-label="در حال بارگذاری">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse overflow-hidden rounded-store border border-line bg-white">
          <div className="aspect-[4/5] bg-cream-200" />
          <div className="space-y-3 p-4"><div className="h-3 w-3/4 rounded bg-cream-200" /><div className="h-3 w-1/2 rounded bg-cream-200" /></div>
        </div>
      ))}
    </div>
  )
}

export function PriceDisplay({ price, oldPrice, className = '' }: { price: number | string; oldPrice?: number | string | null; className?: string }) {
  const numericOldPrice = oldPrice === null || oldPrice === undefined ? 0 : Number(oldPrice)
  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      <span className="font-black text-ink">{formatPrice(price)}</span>
      {numericOldPrice > Number(price) && <del className="text-xs text-ink-muted">{formatPrice(numericOldPrice)}</del>}
    </div>
  )
}

export function RatingDisplay({ rating = 0, count, className = '' }: { rating?: number | string | null; count?: number; className?: string }) {
  const safeRating = Math.max(0, Math.min(5, Number(rating) || 0))
  return (
    <div className={clsx('flex items-center gap-1 text-xs text-ink-muted', className)} aria-label={`امتیاز ${safeRating.toLocaleString('fa-IR')} از ۵`}>
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
      <span className="font-bold text-ink-soft">{safeRating.toLocaleString('fa-IR', { maximumFractionDigits: 1 })}</span>
      {typeof count === 'number' && <span>({count.toLocaleString('fa-IR')})</span>}
    </div>
  )
}

export function QuantitySelector({ value, onChange, min = 1, max = 99, disabled = false, className = '' }: { value: number; onChange: (value: number) => void; min?: number; max?: number; disabled?: boolean; className?: string }) {
  return (
    <div className={clsx('inline-flex h-11 items-center overflow-hidden rounded-lg border border-line bg-white', className)}>
      <button type="button" aria-label="افزایش تعداد" disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="grid h-full w-10 place-items-center text-primary-700 transition hover:bg-cream-100 disabled:opacity-35"><Plus className="h-4 w-4" /></button>
      <span className="grid h-full min-w-11 place-items-center border-x border-line px-2 font-bold" aria-live="polite">{value.toLocaleString('fa-IR')}</span>
      <button type="button" aria-label="کاهش تعداد" disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))} className="grid h-full w-10 place-items-center text-primary-700 transition hover:bg-cream-100 disabled:opacity-35"><Minus className="h-4 w-4" /></button>
    </div>
  )
}
