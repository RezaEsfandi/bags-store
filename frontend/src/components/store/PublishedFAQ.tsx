'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import ContentPageShell from './ContentPageShell'
import { useStorefrontContent } from './StorefrontContentProvider'

export default function PublishedFAQ() {
  const page = useStorefrontContent().pages.faq
  const [open, setOpen] = useState<number | null>(0)
  return <ContentPageShell title={page.title} eyebrow={page.eyebrow} description={page.description}>
    <div className="mx-auto max-w-4xl space-y-3">{page.items.map((item, index) => <section key={`${item.question}-${index}`} className="overflow-hidden rounded-store border border-line bg-white shadow-sm"><button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right"><span className="font-black text-ink">{item.question}</span><ChevronDown className={`h-5 w-5 shrink-0 text-primary-700 transition ${open === index ? 'rotate-180' : ''}`} /></button>{open === index && <p className="whitespace-pre-line border-t border-line bg-cream-50 px-5 py-4 text-sm leading-8 text-ink-muted">{item.answer}</p>}</section>)}</div>
    <section className="rounded-store border border-primary-200 bg-primary-50 p-6 text-center"><h2 className="text-xl font-black text-ink">{page.cta_title}</h2><p className="mt-2 text-sm text-ink-muted">{page.cta_description}</p>{page.cta_label && <Link href={page.cta_href} className="mt-4 inline-flex rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">{page.cta_label}</Link>}</section>
  </ContentPageShell>
}
