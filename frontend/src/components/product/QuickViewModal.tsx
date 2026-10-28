'use client'

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { ArrowLeft, X } from 'lucide-react'
import ProductGallery from '@/components/store/ProductGallery'
import ProductPurchasePanel from '@/components/store/ProductPurchasePanel'
import { productAPI } from '@/lib/api/endpoints'

interface QuickViewModalProps {
  product: any
  isOpen: boolean
  onClose: () => void
}

export default function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const slug = product?.slug
  const { data: productDetail } = useQuery({
    queryKey: ['quick-view-product', slug],
    queryFn: async () => (await productAPI.get(slug)).data,
    enabled: Boolean(slug && isOpen),
  })

  useEffect(() => {
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isOpen, onClose])

  if (!isOpen || !product) return null
  const resolvedProduct = productDetail || product

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-3 md:p-6" role="dialog" aria-modal="true" aria-label={`پیش‌نمایش ${product.name}`}>
      <button type="button" aria-label="بستن پیش‌نمایش" onClick={onClose} className="absolute inset-0 bg-ink/45" />
      <div className="relative max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-store border border-line bg-cream-50 p-4 shadow-soft md:p-6">
        <button type="button" aria-label="بستن پیش‌نمایش" onClick={onClose} className="absolute left-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-primary-700 shadow-sm"><X className="h-4 w-4" /></button>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <ProductGallery images={resolvedProduct.images} productName={resolvedProduct.name} />
          <ProductPurchasePanel product={resolvedProduct} compact onPurchased={onClose} />
        </div>
        <Link href={`/products/${resolvedProduct.slug || resolvedProduct.id}`} onClick={onClose} className="mt-5 inline-flex items-center gap-2 text-sm font-black text-primary-700">مشاهده جزئیات کامل <ArrowLeft className="h-4 w-4" /></Link>
      </div>
    </div>
  )
}
