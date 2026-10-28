'use client'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react'
import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Dialog } from '@/components/ui/dialog'
import type { Product } from '@/lib/lila/types'
import { isLocalMedia } from '@/lib/lila/api-catalog'

export function Gallery({
  product,
  compact = false,
}: {
  product: Product
  compact?: boolean
}) {
  const [index, setIndex] = useState(0),
    [zoom, setZoom] = useState(false),
    start = useRef<number | null>(null)
  const move = (direction: number) =>
    setIndex(
      (i) => (i + direction + product.images.length) % product.images.length,
    )
  return (
    <div className={`product-gallery ${compact ? 'gallery-compact' : ''}`}>
      <div
        className="gallery-main"
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (start.current === null) return
          const delta = e.changedTouches[0].clientX - start.current
          if (Math.abs(delta) > 45) move(delta > 0 ? 1 : -1)
          start.current = null
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            className="gallery-frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Image
              src={product.images[index]}
              unoptimized={isLocalMedia(product.images[index])}
              alt={`${product.name}، ${index === 0 ? 'نمای کامل' : 'جزئیات بافت و طراحی'}`}
              fill
              priority={!compact}
              sizes="(max-width: 767px) 100vw, 50vw"
            />
          </motion.div>
        </AnimatePresence>
        <button
          className="icon-button gallery-zoom"
          onClick={() => setZoom(true)}
          aria-label="بزرگ‌نمایی تصویر"
        >
          <ZoomIn size={21} />
        </button>
        <button
          className="icon-button gallery-prev"
          onClick={() => move(-1)}
          aria-label="تصویر قبلی"
        >
          <ChevronRight size={21} />
        </button>
        <button
          className="icon-button gallery-next"
          onClick={() => move(1)}
          aria-label="تصویر بعدی"
        >
          <ChevronLeft size={21} />
        </button>
        <span className="gallery-counter">
          {(index + 1).toLocaleString('fa-IR')} /{' '}
          {product.images.length.toLocaleString('fa-IR')}
        </span>
      </div>
      <div className="gallery-thumbnails">
        {product.images.map((src, i) => (
          <button
            key={src}
            className={index === i ? 'selected' : ''}
            onClick={() => setIndex(i)}
            aria-label={`نمای ${i + 1} ${product.name}`}
            aria-pressed={index === i}
          >
            <Image src={src} unoptimized={isLocalMedia(src)} alt="" width={76} height={90} />
          </button>
        ))}
      </div>
      <Dialog
        open={zoom}
        onOpenChange={setZoom}
        title={product.name}
        description="نمای بزرگ تصویر محصول"
        className="zoom-dialog"
      >
        <div className="zoom-image">
          <Image
            src={product.images[index]}
            unoptimized={isLocalMedia(product.images[index])}
            alt={product.name}
            fill
            sizes="85vw"
          />
        </div>
      </Dialog>
    </div>
  )
}
