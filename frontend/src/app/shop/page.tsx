import type { Metadata } from 'next'
import { Suspense } from 'react'
import { connection } from 'next/server'
import { Catalog } from '@/components/lila/Catalog'
export const metadata: Metadata = {
  title: 'فروشگاه کیف',
  description: 'همهٔ کیف‌های لیلا، با انتخاب رنگ، مدل و قیمت دلخواه.',
  alternates: { canonical: '/shop' },
}
export default async function ShopPage() {
  await connection()
  return (
    <Suspense
      fallback={
        <div className="container-lila page-container" style={{ minHeight: '100svh' }} role="status">در حال چیدن کیف‌ها…</div>
      }
    >
      <Catalog />
    </Suspense>
  )
}
