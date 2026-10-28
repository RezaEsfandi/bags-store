'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { resolveMediaUrl } from '@/lib/storefront'
export function Brand() {
  const { brand } = useStorefrontContent()
  return (
    <Link href="/" className="brand-mark" aria-label={`${brand.name}، خانه`}>
      {brand.logo ? (
        <Image src={resolveMediaUrl(brand.logo)} alt={brand.logo_alt || brand.name} width={90} height={62} unoptimized />
      ) : (
        <><span>{brand.name}</span>{brand.logo_alt && <small>{brand.logo_alt}</small>}</>
      )}
    </Link>
  )
}
