'use client'

import Link from 'next/link'
import { Mail } from 'lucide-react'
import BrandLogo from '@/components/store/BrandLogo'
import DecorativeBotanicals from '@/components/store/DecorativeBotanicals'
import TrustBenefits from '@/components/store/TrustBenefits'
import NewsletterSection from '@/components/home/NewsletterSection'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { isPublishedStorefrontLink } from '@/lib/storefront-content'

export default function Footer() {
  const content = useStorefrontContent()
  const { brand, footer, contact } = content
  const customerLinks = footer.customer_links.filter(item => isPublishedStorefrontLink(content, item.href)).map(item => [item.label, item.href])
  const aboutLinks = footer.about_links.filter(item => isPublishedStorefrontLink(content, item.href)).map(item => [item.label, item.href])
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-line bg-cream-200 text-ink">
      <div className="mx-auto max-w-[1480px] px-4 pt-5 lg:px-8">
        <TrustBenefits compact />
      </div>

      <div className="relative mx-auto grid max-w-[1480px] gap-9 px-4 py-10 md:grid-cols-2 lg:grid-cols-[1.25fr_.7fr_.7fr_1.2fr] lg:px-8 lg:py-12">
        <DecorativeBotanicals className="pointer-events-none absolute -bottom-4 -right-12 h-40 w-60 opacity-50" />
        <div className="relative z-10">
          <BrandLogo />
          <p className="mt-4 max-w-sm text-sm leading-7 text-ink-muted">
            {footer.description}
          </p>
          {footer.story_label && content.pages.about.enabled && <Link href="/about" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary-700 hover:text-primary-500">{footer.story_label} <span aria-hidden="true">←</span></Link>}
          <div className="mt-4 space-y-2 text-xs text-ink-muted">{contact.phone && <p><a href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a></p>}{contact.mobile && <p><a href={`tel:${contact.mobile}`} dir="ltr">{contact.mobile}</a></p>}{contact.email && <p><a href={`mailto:${contact.email}`}>{contact.email}</a></p>}{contact.address && <p>{contact.address}</p>}<div className="flex flex-wrap gap-3">{(['instagram', 'telegram', 'whatsapp'] as const).map((key, index) => contact[key] ? <a key={key} href={contact[key]} target="_blank" rel="noopener noreferrer">{['اینستاگرام', 'تلگرام', 'واتساپ'][index]}</a> : null)}</div></div>
        </div>

        <FooterLinks title={footer.customer_title} links={customerLinks} />
        <FooterLinks title={footer.about_title} links={aboutLinks} />

        <div className="relative z-10">
          <div className="mb-3 flex items-center gap-2"><Mail className="h-5 w-5 text-primary-600" /><h2 className="font-black">{footer.newsletter_title}</h2></div>
          <p className="mb-4 text-xs leading-6 text-ink-muted">{footer.newsletter_text}</p>
          <NewsletterSection variant="footer" />
        </div>
      </div>

      <div className="border-t border-line bg-[#f5ece2]/70">
        <div className="mx-auto flex max-w-[1480px] flex-col items-center justify-between gap-3 px-4 py-4 text-center text-[11px] text-ink-muted sm:flex-row lg:px-8">
          <p>© {new Date().getFullYear().toLocaleString('fa-IR', { useGrouping: false })} {brand.name} · {footer.copyright}</p>
          <p>{footer.credit_text}</p>
        </div>
      </div>
    </footer>
  )
}

function FooterLinks({ title, links }: { title: string; links: string[][] }) {
  return (
    <div className="relative z-10">
      <h2 className="mb-4 font-black">{title}</h2>
      <ul className="space-y-2.5 text-sm text-ink-muted">
        {links.map(([label, href]) => <li key={label}><Link href={href} className="transition hover:text-primary-700">{label}</Link></li>)}
      </ul>
    </div>
  )
}
