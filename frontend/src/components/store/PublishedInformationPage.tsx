'use client'

import Link from 'next/link'
import ContentPageShell, { ProseCard } from './ContentPageShell'
import { useStorefrontContent } from './StorefrontContentProvider'
import type { InformationPageKey } from '@/lib/storefront-content'
import { resolveMediaUrl } from '@/lib/storefront'

export default function PublishedInformationPage({ page: key }: { page: InformationPageKey }) {
  const page = useStorefrontContent().pages[key]
  if (!page.enabled) return <div className="mx-auto max-w-3xl p-10 text-center"><h1 className="text-2xl font-black">این صفحه در دسترس نیست</h1><Link href="/" className="mt-5 inline-block text-primary-700">بازگشت به فروشگاه</Link></div>
  const cards = key === 'privacy' ? [] : page.sections.slice(0, 3)
  const sections = key === 'privacy' ? page.sections : page.sections.slice(3)
  return <ContentPageShell title={page.title} eyebrow={page.eyebrow} description={page.description} image={page.image ? resolveMediaUrl(page.image) : ''}>
    {cards.length > 0 && <div className="grid gap-4 md:grid-cols-3">{cards.map((section, index) => <section key={`${section.title}-${index}`} className="rounded-store border border-line bg-white p-5 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-full bg-primary-50 font-black text-primary-700">{(index + 1).toLocaleString('fa-IR')}</span><h2 className="mt-4 font-black text-ink">{section.title}</h2><p className="mt-3 whitespace-pre-line text-sm leading-8 text-ink-muted">{section.body}</p></section>)}</div>}
    {sections.map((section, index) => <ProseCard key={`${section.title}-${index}`} title={section.title}><p className="whitespace-pre-line">{section.body}</p></ProseCard>)}
    {page.cta_label && <div className="rounded-store border border-primary-200 bg-primary-50 p-6 text-center"><Link href={page.cta_href} className="inline-flex rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">{page.cta_label}</Link></div>}
  </ContentPageShell>
}
