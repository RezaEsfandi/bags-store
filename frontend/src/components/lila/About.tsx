'use client'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Heart, Sparkles, Truck, RotateCcw } from 'lucide-react'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { resolveMediaUrl } from '@/lib/storefront'
import { useStoreConfig } from './CatalogProvider'
type InformationSection = { title: string; body: string }
export function About() {
  const { pages, benefits, contact } = useStorefrontContent()
  const { data: config } = useStoreConfig()
  const page = pages.about
  if (!page.enabled) return <div className="about-information container-lila"><h1>این صفحه منتشر نشده است.</h1><Link href="/shop">مشاهده محصولات</Link></div>
  return (
    <div className="about-page">
      <section className="about-hero container-lila">
        <div>
          <span className="eyebrow">{page.eyebrow}</span>
          <h1 className="whitespace-pre-line">{page.title}</h1>
          <p className="whitespace-pre-line">{page.description}</p>
          {page.cta_label && page.cta_href && <Link href={page.cta_href} className="lila-button button-primary">
            {page.cta_label}
            <ArrowLeft size={17} />
          </Link>}
        </div>
        {page.image && <div className="about-hero-image">
          <Image
            src={resolveMediaUrl(page.image)}
            alt={page.title}
            unoptimized
            fill
            priority
            sizes="(max-width:767px) 100vw, 50vw"
          />
        </div>}
      </section>
      <section className="about-values container-lila">
        {benefits.filter(item => item.enabled).slice(0, 3).map(({ title, description }, index) => {
          const Icon = [Heart, Sparkles, ArrowLeft][index]
          return <div key={title}>
            <Icon size={28} strokeWidth={1.3} />
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        })}
      </section>
      {page.sections.map((section, index) => <section id={index === 0 ? 'shopping-guide' : undefined} className="about-information container-lila" key={`${index}-${section.title}`}>
        <h2>{section.title}</h2><p className="whitespace-pre-line">{section.body}</p>
      </section>)}
      {config?.demo_mode && <section className="about-information container-lila"><p>محیط توسعه: پرداخت‌ها آزمایشی هستند و وجه واقعی دریافت نمی‌شود. سفارش‌ها در حساب کاربری ثبت و قابل پیگیری‌اند.</p></section>}
      <section
        id="delivery"
        className="about-information delivery-information container-lila"
      >
        {pages.shipping.enabled && <><span className="eyebrow">{pages.shipping.eyebrow}</span>
        <h2>{pages.shipping.title}</h2>
        <div>
          <Truck size={25} />
          <p className="whitespace-pre-line">{pages.shipping.description}</p>
        </div>
        {pages.shipping.sections.map((section: InformationSection, index) => <div key={`${index}-${section.title}`}><p className="whitespace-pre-line"><strong>{section.title}: </strong>{section.body}</p></div>)}
        {pages.shipping.cta_label && pages.shipping.cta_href && <Link href={pages.shipping.cta_href}>{pages.shipping.cta_label} <ArrowLeft size={15} /></Link>}</>}
        {pages.returns.enabled && <><h2>{pages.returns.title}</h2><div>
          <RotateCcw size={24} />
          <p className="whitespace-pre-line">{pages.returns.description}</p>
        </div>
        {pages.returns.sections.map((section: InformationSection, index) => <div key={`${index}-${section.title}`}><p className="whitespace-pre-line"><strong>{section.title}: </strong>{section.body}</p></div>)}
        {pages.returns.cta_label && pages.returns.cta_href && <Link href={pages.returns.cta_href}>{pages.returns.cta_label} <ArrowLeft size={15} /></Link>}</>}
        {contact.email && <p><a href={`mailto:${contact.email}`}>{contact.email}</a></p>}
        {contact.phone && <p><a href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a></p>}
      </section>
    </div>
  )
}
