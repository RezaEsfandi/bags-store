'use client'

import { Feather, PackageCheck, RefreshCcw, ShieldCheck, Truck } from 'lucide-react'
import { useStorefrontContent } from './StorefrontContentProvider'

const icons = { shield: ShieldCheck, truck: Truck, refresh: RefreshCcw, feather: Feather, package: PackageCheck }

export default function TrustBenefits({ compact = false }: { compact?: boolean }) {
  const benefits = useStorefrontContent().benefits.filter(item => item.enabled)
  if (!benefits.length) return null
  return (
    <section aria-label="مزایای خرید" className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
      {benefits.map(({ title, description, icon }, index) => {
        const Icon = icons[icon as keyof typeof icons] || ShieldCheck
        return (
        <div key={title} className={`flex items-center gap-3 rounded-store border border-line bg-cream-100 ${compact ? 'p-3' : 'p-4 md:p-5'}`}>
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-primary-700 shadow-sm">
            <Icon className="h-5 w-5" />
          </div>
          <div><h3 className="text-sm font-bold text-ink md:text-base">{title}</h3><p className="mt-1 text-[11px] text-ink-muted md:text-xs">{description}</p></div>
        </div>
      )})}
    </section>
  )
}
