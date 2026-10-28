'use client'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  Sparkles,
  Truck,
  PackageCheck,
  ShieldCheck,
  RotateCcw,
  Feather,
  Heart,
} from 'lucide-react'
import { useCatalog,CatalogStatus } from './CatalogProvider'
import { ProductGrid } from './ProductCard'
import { SectionHeading } from './SectionHeading'
import { Reveal } from './Reveal'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { resolveMediaUrl } from '@/lib/storefront'
import { isLocalMedia } from '@/lib/lila/api-catalog'

const benefitIcons = { truck: Truck, package: PackageCheck, shield: ShieldCheck, refresh: RotateCcw, feather: Feather }

export function Benefits() {
  const { benefits, home } = useStorefrontContent()
  const enabled = benefits.filter(item => item.enabled)
  if (!enabled.length) return null
  return (
    <section className="benefits-strip" aria-label={home.benefits_title}>
      <div className="container-lila benefits-inner">
        {enabled.map(({ icon, title, description }) => {
          const Icon = benefitIcons[icon as keyof typeof benefitIcons] || ShieldCheck
          return <Link href={icon === 'package' ? '/orders' : '/about#delivery'} key={title}>
            <Icon size={31} strokeWidth={1.35} />
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          </Link>
        })}
      </div>
    </section>
  )
}
export function Home() {
  const {products,categories,colors:palette}=useCatalog()
  const { home, brand } = useStorefrontContent()
  const categoryCards = categories.map(category => {
    const configured = home.categories.find(item => item.enabled && (
      item.href.split(/[?#]/)[0].replace(/\/$/, '') === `/category/${category.id}` ||
      item.href.startsWith('/products?') && new URLSearchParams(item.href.split('?')[1]).get('categories') === category.id
    ))
    return { ...category, image: configured?.image || category.image }
  })
  const newProducts = products.filter(product => product.isNew)
  const trendingProducts = products.filter(product => product.trending)
  const campaignProduct = products.find(product => product.colors.some(color =>
    new URLSearchParams(home.seasonal.cta_href.split('?')[1] || '').get('color') === (color.filterId || color.id)))
  const looks = [
    { image: home.story.image, name: home.story.title, href: home.story.cta_href },
    ...(home.seasonal.enabled ? [{ image: home.seasonal.image, name: home.seasonal.title, href: home.seasonal.cta_href }] : []),
    ...categoryCards.slice(0, 1).map(category => ({ image: category.image, name: category.name, href: `/category/${category.id}` })),
  ].filter(item => item.image && item.href)
  return (
    <>
      {home.hero.enabled && <section className="fashion-hero">
        <div className="hero-photo">
          <Image
            src={resolveMediaUrl(home.hero.image)}
            alt={home.hero.title}
            unoptimized={isLocalMedia(resolveMediaUrl(home.hero.image))}
            fill
            priority
            sizes="(max-width: 767px) 100vw, 56vw"
          />
          <span className="hero-photo-note">
            {brand.tagline} <Heart size={20} />
          </span>
        </div>
        <div className="container-lila hero-content">
          <div className="hero-copy">
            <span className="eyebrow">
              <span /> {home.hero.eyebrow}
            </span>
            <h1 className="whitespace-pre-line">{home.hero.title}</h1>
            <p>{home.hero.description}</p>
            <div className="hero-buttons">
              {home.hero.primary_label && home.hero.primary_href && <Link href={home.hero.primary_href} className="lila-button button-primary">
                {home.hero.primary_label} <ArrowLeft size={18} />
              </Link>}
              {home.hero.secondary_label && home.hero.secondary_href && <Link
                href={home.hero.secondary_href}
                className="lila-button button-outline"
              >
                {home.hero.secondary_label}
              </Link>}
            </div>
            <span className="hero-signature">
              {brand.tagline} <Sparkles size={15} />
            </span>
          </div>
        </div>
      </section>}
      <CatalogStatus/>
      <section
        className="category-section container-lila"
        aria-label={home.categories_title}
      >
        <div className="category-row">
          {categoryCards.map((c) => (
            <Link
              href={`/category/${c.id}`}
              key={c.id}
              className="category-item"
            >
              <div className="category-circle">
                <Image
                  src={resolveMediaUrl(c.image)}
                  unoptimized={isLocalMedia(resolveMediaUrl(c.image))}
                  alt={c.name}
                  fill
                  sizes="140px"
                />
              </div>
              <h2>{c.name}</h2>
            </Link>
          ))}
        </div>
      </section>
      <section className="store-section container-lila">
        <SectionHeading
          title="تازه رسیدن!"
          subtitle="جدیدترین کیف‌ها، مخصوص روزهای خاص شما ✨"
          href="/shop?collection=new"
        />
        <Reveal>
          <ProductGrid products={(newProducts.length ? newProducts : products).slice(0, 6)} />
        </Reveal>
      </section>
      {home.seasonal.enabled && <section className="campaign-section">
        <div className="campaign-photo campaign-left">
          <Image
            src={resolveMediaUrl(home.seasonal.image)}
            alt={home.seasonal.title}
            unoptimized={isLocalMedia(resolveMediaUrl(home.seasonal.image))}
            fill
            sizes="(max-width: 767px) 40vw, 28vw"
          />
        </div>
        <div className="campaign-copy">
          <span className="eyebrow">{home.seasonal.eyebrow}</span>
          <h2 className="whitespace-pre-line">{home.seasonal.title}</h2>
          <p>{home.seasonal.description}</p>
          {home.seasonal.cta_label && home.seasonal.cta_href && <Link href={home.seasonal.cta_href} className="lila-button button-primary">
            {home.seasonal.cta_label} <ArrowLeft size={17} />
          </Link>}
        </div>
        <div className="campaign-photo campaign-right">
          <Image
            src={resolveMediaUrl(campaignProduct?.images[0] || home.seasonal.image)}
            alt={campaignProduct?.name || home.seasonal.title}
            unoptimized={isLocalMedia(resolveMediaUrl(campaignProduct?.images[0] || home.seasonal.image))}
            fill
            sizes="25vw"
          />
        </div>
        <Sparkles className="campaign-sparkle" size={32} strokeWidth={1} />
      </section>}
      {home.best_sellers.enabled && <section className="store-section container-lila">
        <SectionHeading
          title={home.best_sellers.title}
          subtitle={home.best_sellers.subtitle}
          href={home.best_sellers.href || '/shop'}
        />
        <Reveal>
          <ProductGrid products={(trendingProducts.length ? trendingProducts : [...products].sort((a,b) => b.createdAt-a.createdAt)).slice(0, 6)} />
        </Reveal>
      </section>}
      <section className="color-section container-lila">
        <div>
          <h2>خرید بر اساس رنگ</h2>
          <p>رنگ مورد علاقه‌ات رو انتخاب کن</p>
        </div>
        <div className="color-chips">
          {palette.slice(0, 5).map((c) => (
            <Link
              href={`/shop?color=${c.id}`}
              key={c.id}
              style={{ backgroundColor: c.surface }}
            >
              <span className="color-orb" style={{ backgroundColor: c.hex }} />
              {c.name}
              <ArrowLeft size={15} />
            </Link>
          ))}
        </div>
      </section>
      {home.story.enabled && <section className="look-section container-lila">
        <div className="look-intro">
          <Sparkles size={27} strokeWidth={1} />
          <span className="eyebrow">{home.story.eyebrow}</span>
          <h2>{home.story.title}</h2>
          <p className="whitespace-pre-line">{home.story.description}</p>
          {home.story.cta_label && home.story.cta_href && <Link href={home.story.cta_href} className="lila-button button-primary button-sm">
            {home.story.cta_label} <ArrowLeft size={16} />
          </Link>}
        </div>
        {looks.map((l) => (
          <Link href={l.href} key={`${l.href}-${l.name}`} className="look-tile">
            <Image
              src={resolveMediaUrl(l.image)}
              unoptimized={isLocalMedia(resolveMediaUrl(l.image))}
              alt={l.name}
              fill
              sizes="(max-width: 767px) 55vw, 25vw"
            />
            <span>
              {l.name}
              <ArrowLeft size={14} />
            </span>
          </Link>
        ))}
      </section>}
      <Benefits />
    </>
  )
}
