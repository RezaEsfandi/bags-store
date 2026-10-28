import type { Metadata } from 'next'
import { fetchServerApi } from '@/lib/server-api'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  try {
    const response = await fetchServerApi(`/products/?slug=${encodeURIComponent(slug)}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) })
    if (!response.ok) return { title: 'محصولات' }
    const product = (await response.json()).results?.[0]
    if (!product) return { title: 'محصول پیدا نشد', robots: { index: false } }
    return { title: product.meta_title || product.name, description: product.meta_description || product.short_description || undefined,
      alternates: { canonical: `/products/${encodeURIComponent(slug)}` },
      openGraph: { title: product.name, images: product.primary_image?.image ? [product.primary_image.image] : [] } }
  } catch { return { title: 'محصولات' } }
}

export default function ProductLayout({ children }: { children: React.ReactNode }) { return children }
