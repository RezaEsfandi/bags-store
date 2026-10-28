'use client'

import { useQuery } from '@tanstack/react-query'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Heart, Quote } from 'lucide-react'
import { productAPI, reviewAPI } from '@/lib/api/endpoints'
import { resolveMediaUrl } from '@/lib/storefront'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { SectionHeader } from '@/components/store/StorePrimitives'
import TrustBenefits from '@/components/store/TrustBenefits'
import DecorativeBotanicals from '@/components/store/DecorativeBotanicals'
import ProductCarousel from './ProductCarousel'

export default function HomeStorefront() {
  const { home, brand, benefits } = useStorefrontContent()
  const categories = home.categories.filter(item => item.enabled)
  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: async () => (await productAPI.bestSellers()).data,
    enabled: home.best_sellers.enabled,
  })
  const products = productsData?.results || productsData || []

  const { data: reviewsData } = useQuery({
    queryKey: ['home-approved-reviews'],
    queryFn: async () => (await reviewAPI.list({ is_approved: true, page_size: 6 })).data,
    enabled: home.testimonials.enabled,
  })
  const reviews = (reviewsData?.results || reviewsData || []).filter((review: { is_approved?: boolean }) => review.is_approved !== false)

  return (
    <div>
      {home.hero.enabled && <section className="mx-auto max-w-[1480px] px-4 pt-4 lg:px-8">
        <div className="relative isolate min-h-[430px] overflow-hidden rounded-store border border-line bg-cream-100 shadow-card md:min-h-[520px]">
          <Image unoptimized src={resolveMediaUrl(home.hero.image)} alt={home.hero.title} fill priority sizes="(min-width: 1480px) 1420px, 100vw" className="-z-20 object-cover object-[38%_center] md:object-center" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#fff8ee]/95 via-[#fff8ee]/70 to-transparent" />
          <div className="flex min-h-[430px] max-w-2xl flex-col justify-center px-6 py-12 md:min-h-[520px] md:px-14 lg:px-20">
            <span className="mb-3 text-sm font-bold text-primary-700">{home.hero.eyebrow}</span>
            <h1 className="max-w-xl text-4xl font-black leading-[1.35] text-ink md:text-6xl">{home.hero.title}</h1>
            <p className="mt-4 max-w-lg text-sm leading-8 text-ink-soft md:text-lg">{home.hero.description}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {home.hero.primary_label && <Link href={home.hero.primary_href} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-primary-500">{home.hero.primary_label} <ArrowLeft className="h-4 w-4" /></Link>}
              {home.hero.secondary_label && <Link href={home.hero.secondary_href} className="rounded-xl border border-primary-400 bg-white/80 px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-white">{home.hero.secondary_label}</Link>}
            </div>
          </div>
          <Heart className="absolute left-[46%] top-12 hidden h-14 w-14 rotate-[-12deg] text-peach-500 md:block" strokeWidth={1.5} />
        </div>
      </section>}

      {categories.length > 0 && <section className="mx-auto max-w-[1320px] px-4 py-14 lg:px-8 lg:py-20">
        <SectionHeader title={home.categories_title} subtitle={home.categories_subtitle} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {categories.map((category) => (
            <Link key={category.title} href={category.href} className="group relative aspect-[4/5] overflow-hidden rounded-store border border-line bg-cream-100 shadow-sm">
              <Image unoptimized src={resolveMediaUrl(category.image)} alt={category.title} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent px-4 pb-4 pt-16 text-white">
                <h3 className="text-lg font-black md:text-xl">{category.title}</h3><p className="mt-1 hidden text-xs text-white/85 sm:block">{category.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>}

      {home.best_sellers.enabled && <section className="border-y border-line bg-cream-100 py-14 lg:py-20">
        <div className="mx-auto max-w-[1480px] px-4 lg:px-8">
          <SectionHeader title={home.best_sellers.title} subtitle={home.best_sellers.subtitle} align="start" action={home.best_sellers.link_label ? <Link href={home.best_sellers.href} className="text-sm font-bold text-primary-700">{home.best_sellers.link_label}</Link> : undefined} />
          <ProductCarousel products={products} isLoading={productsLoading} />
        </div>
      </section>}

      {home.seasonal.enabled && <section className="mx-auto max-w-[1480px] px-4 py-14 lg:px-8 lg:py-20">
        <div className="relative isolate min-h-72 overflow-hidden rounded-store border border-line bg-cream-100 shadow-card md:min-h-96">
          <Image unoptimized src={resolveMediaUrl(home.seasonal.image)} alt={home.seasonal.title} fill sizes="(min-width: 1480px) 1420px, 100vw" className="-z-20 object-cover object-left" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#fff9f0]/95 via-[#fff9f0]/65 to-transparent" />
          <div className="flex min-h-72 max-w-2xl flex-col justify-center px-6 py-10 md:min-h-96 md:px-14">
            <span className="text-sm font-bold text-primary-700">{home.seasonal.eyebrow}</span>
            <h2 className="mt-2 text-3xl font-black text-ink md:text-5xl">{home.seasonal.title}</h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-ink-soft md:text-base">{home.seasonal.description}</p>
            {home.seasonal.cta_label && <Link href={home.seasonal.cta_href} className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">{home.seasonal.cta_label} <ArrowLeft className="h-4 w-4" /></Link>}
          </div>
        </div>
      </section>}

      {benefits.some(item => item.enabled) && <section className="mx-auto max-w-[1320px] px-4 pb-14 lg:px-8 lg:pb-20">
        <SectionHeader title={home.benefits_title || `چرا ${brand.name}؟`} subtitle={home.benefits_subtitle} />
        <TrustBenefits />
      </section>}

      {home.story.enabled && <section className="relative overflow-hidden border-y border-line bg-cream-200 py-14 lg:py-20">
        <DecorativeBotanicals className="absolute -bottom-8 right-0 h-56 w-80 opacity-45" />
        <DecorativeBotanicals mirrored className="absolute -left-12 top-0 h-44 w-64 opacity-25" />
        <div className="relative mx-auto grid max-w-[1120px] items-center gap-10 px-4 md:grid-cols-[.8fr_1.2fr] lg:px-8">
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[50%_46%_52%_44%] border-8 border-white/70 shadow-card"><Image unoptimized src={resolveMediaUrl(home.story.image)} alt={home.story.title} fill sizes="380px" className="object-cover" /></div>
          <div><span className="text-sm font-bold text-primary-700">{home.story.eyebrow}</span><h2 className="mt-2 text-3xl font-black text-ink md:text-4xl">{home.story.title}</h2><p className="mt-5 whitespace-pre-line text-sm leading-8 text-ink-soft md:text-base">{home.story.description}</p>{home.story.cta_label && <Link href={home.story.cta_href} className="mt-5 inline-flex items-center gap-2 text-sm font-black text-primary-700">{home.story.cta_label} <ArrowLeft className="h-4 w-4" /></Link>}</div>
        </div>
      </section>}

      {home.testimonials.enabled && reviews.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-4 py-14 lg:px-8 lg:py-20">
          <SectionHeader title={home.testimonials.title} subtitle={home.testimonials.subtitle} />
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.slice(0, 3).map((review: { id: number; rating: number; title?: string; comment: string; user?: { full_name?: string } }) => (
              <article key={review.id} className="relative rounded-store border border-line bg-white p-6 shadow-sm">
                <Quote className="absolute left-5 top-5 h-8 w-8 text-peach-300" />
                <div className="text-amber-400" aria-label={`${review.rating} ستاره`}>{'★'.repeat(Math.max(1, Math.min(5, review.rating)))}</div>
                {review.title && <h3 className="mt-4 font-black text-ink">{review.title}</h3>}
                <p className="mt-3 text-sm leading-7 text-ink-muted">{review.comment}</p>
                <p className="mt-4 text-xs font-bold text-primary-700">{review.user?.full_name || 'خریدار فروشگاه'}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
