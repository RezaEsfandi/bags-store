import type { ReactNode } from 'react'
import { Breadcrumbs, PageHeroBanner } from '@/components/store/StorePrimitives'
import { STORE_ASSETS } from '@/lib/storefront'

export default function ContentPageShell({ title, eyebrow, description, children, image = STORE_ASSETS.seasonal }: { title: string; eyebrow: string; description: string; children: ReactNode; image?: string }) {
  return <div className="pb-14"><div className="mx-auto max-w-[1180px] px-4 pt-5 lg:px-8"><Breadcrumbs items={[{ label: title }]} className="mb-4" /><PageHeroBanner unoptimized title={title} eyebrow={eyebrow} description={description} image={image} className="min-h-44" /><div className="mt-8 space-y-5">{children}</div></div></div>
}

export function ProseCard({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-store border border-line bg-white p-6 shadow-sm md:p-8"><h2 className="text-xl font-black text-ink md:text-2xl">{title}</h2><div className="mt-4 space-y-3 text-sm leading-8 text-ink-soft md:text-base">{children}</div></section>
}
