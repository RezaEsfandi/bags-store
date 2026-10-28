'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Expand } from 'lucide-react'
import { resolveMediaUrl } from '@/lib/storefront'

export type ProductImage = {
  id?: number
  image?: string
  alt_text?: string
  is_primary?: boolean
}

export default function ProductGallery({ images, productName }: { images?: ProductImage[]; productName: string }) {
  const gallery = images?.length ? images : [{ image: '/placeholder-product.svg', alt_text: productName }]
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => setActiveIndex(0), [productName])

  const activeImage = gallery[Math.min(activeIndex, gallery.length - 1)]
  const activeAlt = activeImage.alt_text || productName

  return (
    <section aria-label="گالری محصول" className="grid min-w-0 gap-3 lg:grid-cols-[88px_minmax(0,1fr)]">
      <div className="order-2 flex gap-2 overflow-x-auto pb-1 lg:order-1 lg:max-h-[650px] lg:flex-col lg:overflow-y-auto lg:pb-0">
        {gallery.map((image, index) => {
          const alt = image.alt_text || `${productName} ${index + 1}`
          return (
            <button
              key={image.id || `${image.image}-${index}`}
              type="button"
              aria-label={`نمایش تصویر ${alt}`}
              aria-pressed={activeIndex === index}
              onClick={() => setActiveIndex(index)}
              className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-cream-100 transition lg:w-full ${activeIndex === index ? 'border-primary-600 shadow-sm' : 'border-line hover:border-primary-300'}`}
            >
              <Image src={resolveMediaUrl(image.image)} alt="" fill sizes="88px" className="object-cover" />
            </button>
          )
        })}
      </div>

      <div className="relative order-1 aspect-[4/5] min-h-0 overflow-hidden rounded-store border border-line bg-cream-100 shadow-card lg:order-2">
        <Image src={resolveMediaUrl(activeImage.image)} alt={activeAlt} fill priority sizes="(max-width: 1024px) 100vw, 46vw" className="object-cover" />
        <span className="absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-full border border-line bg-white/90 text-primary-700 shadow-sm" aria-hidden="true">
          <Expand className="h-4 w-4" />
        </span>
      </div>
    </section>
  )
}
