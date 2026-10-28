import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Catalog } from '@/components/lila/Catalog'
export const metadata: Metadata = {
  title: 'فروشگاه کیف',
  description: 'همهٔ کیف‌های لیلا، با انتخاب رنگ، مدل و قیمت دلخواه.',
  alternates: { canonical: '/shop' },
}
export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="container-lila page-container">در حال چیدن کیف‌ها…</div>
      }
    >
      <Catalog />
    </Suspense>
  )
}
