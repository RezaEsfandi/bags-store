'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useStorefrontContent } from './StorefrontContentProvider'
import { resolveMediaUrl } from '@/lib/storefront'

type BrandLogoProps = {
  compact?: boolean
  className?: string
}

export default function BrandLogo({ compact = false, className = '' }: BrandLogoProps) {
  const { brand } = useStorefrontContent()
  return (
    <Link
      href="/"
      aria-label={`${brand.name}، صفحه اصلی`}
      title={brand.description}
      className={`inline-flex items-center gap-2.5 text-ink ${className}`}
    >
      <span className="relative grid h-11 w-11 shrink-0 place-items-center">
        {brand.logo ? <Image src={resolveMediaUrl(brand.logo)} unoptimized alt={brand.logo_alt} fill sizes="44px" className="object-contain" /> : <svg aria-hidden="true" viewBox="0 0 52 52" className="h-full w-full fill-none">
          <path d="M10 34a16 16 0 0 1 32 0" stroke="#9A623E" strokeWidth="4" strokeLinecap="round" />
          <path d="M15 34a11 11 0 0 1 22 0" stroke="#E8A184" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 34a6 6 0 0 1 12 0" stroke="#8D9C7A" strokeWidth="4" strokeLinecap="round" />
          <path d="M9 37h34" stroke="#513627" strokeWidth="2.5" strokeLinecap="round" />
        </svg>}
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${compact ? 'text-xl' : 'text-2xl md:text-[1.7rem]'} max-w-[12rem] truncate font-black tracking-tight md:max-w-xs`}>
          {brand.name}
        </span>
        {!compact && (
          <span className="mt-1.5 max-w-[12rem] truncate text-[10px] font-medium tracking-wide text-ink-muted md:max-w-xs">
            {brand.tagline}
          </span>
        )}
      </span>
    </Link>
  )
}
