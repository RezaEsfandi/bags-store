'use client'

import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MessageCircle, PackageSearch } from 'lucide-react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import ProductGallery, { type ProductImage } from '@/components/store/ProductGallery'
import ProductPurchasePanel, { type PurchaseProduct, type ProductVariant } from '@/components/store/ProductPurchasePanel'
import ProductCarousel from '@/components/store/home/ProductCarousel'
import TrustBenefits from '@/components/store/TrustBenefits'
import { Breadcrumbs, EmptyState, LoadingSkeleton, RatingDisplay, SectionHeader } from '@/components/store/StorePrimitives'
import { productAPI, reviewAPI } from '@/lib/api/endpoints'

type ProductDetail = PurchaseProduct & {
  description?: string
  category?: { name?: string; slug?: string } | null
  age_group?: string
  gender?: string
  specifications?: Record<string, string>
  images?: ProductImage[]
  variants?: ProductVariant[]
  views_count?: number
  sales_count?: number
}

type ProductReview = {
  id: number
  rating: number
  title?: string
  comment: string
  user?: { full_name?: string }
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>()
  const slug = params.slug
  const [activeTab, setActiveTab] = useState<'description' | 'specs' | 'reviews'>('description')

  const { data: product, isLoading, error, refetch } = useQuery<ProductDetail>({
    queryKey: ['product', slug],
    queryFn: async () => (await productAPI.get(slug)).data,
  })
  const { data: similarData, isLoading: similarLoading } = useQuery({
    queryKey: ['similar-products', slug],
    queryFn: async () => (await productAPI.similar(slug)).data,
    enabled: Boolean(product),
  })
  const { data: reviewsData } = useQuery({
    queryKey: ['product-reviews', product?.id],
    queryFn: async () => (await reviewAPI.list({ product: product!.id, is_approved: true })).data,
    enabled: Boolean(product?.id),
  })
  const { data: statistics } = useQuery({
    queryKey: ['product-review-statistics', product?.id],
    queryFn: async () => (await reviewAPI.statistics(product!.id)).data,
    enabled: Boolean(product?.id),
  })

  if (isLoading) {
    return <div className="mx-auto max-w-[1380px] px-4 py-10 lg:px-8"><LoadingSkeleton count={2} className="lg:grid-cols-2" /></div>
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="محصول پیدا نشد" description="ممکن است این محصول حذف شده یا نشانی آن تغییر کرده باشد." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button>} />
      </div>
    )
  }

  const reviews: ProductReview[] = reviewsData?.results || reviewsData || []
  const similarProducts = similarData?.results || similarData || []
  const productForPurchase: ProductDetail = {
    ...product,
    average_rating: statistics?.average_rating ?? product.average_rating,
    reviews_count: statistics?.total_reviews ?? product.reviews_count,
  }

  const specifications = [
    ...Object.entries(product.specifications || {}),
    ['دسته‌بندی', product.category?.name],
    ['برند', product.brand?.name],
    ['گروه سنی', product.age_group ? ({ newborn: 'نوزاد (۰ تا ۳ ماه)', infant: 'نوزاد (۳ تا ۱۲ ماه)', toddler: 'نوپا (۱ تا ۳ سال)', preschool: 'پیش‌دبستانی (۳ تا ۵ سال)', grade_school: 'کودک (۵ تا ۱۲ سال)', teen: 'نوجوان (۱۲ سال به بالا)' } as Record<string, string>)[product.age_group] || product.age_group : undefined],
    ['مناسب برای', product.gender === 'girl' || product.gender === 'girls' ? 'دختران' : product.gender === 'boy' || product.gender === 'boys' ? 'پسران' : product.gender === 'unisex' ? 'دختران و پسران' : undefined],
  ].filter((item): item is [string, string] => Boolean(item[1]))

  return (
    <div className="pb-10">
      <div className="mx-auto max-w-[1380px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'محصولات', href: '/products' }, ...(product.category?.name ? [{ label: product.category.name, href: `/products?categories=${product.category.slug || ''}` }] : []), { label: product.name }]} className="mb-5" />

        <div className="grid items-start gap-7 lg:grid-cols-[1.12fr_.88fr] lg:gap-10">
          <ProductGallery images={product.images} productName={product.name} />
          <div className="lg:sticky lg:top-40">
            <ProductPurchasePanel product={productForPurchase} />
          </div>
        </div>

        <div className="mt-8"><TrustBenefits /></div>

        <section className="mt-10 overflow-hidden rounded-store border border-line bg-white" aria-label="اطلاعات محصول">
          <div role="tablist" aria-label="جزئیات محصول" className="grid grid-cols-3 border-b border-line bg-cream-100">
            <TabButton active={activeTab === 'description'} onClick={() => setActiveTab('description')}>توضیحات محصول</TabButton>
            <TabButton active={activeTab === 'specs'} onClick={() => setActiveTab('specs')}>مشخصات</TabButton>
            <TabButton active={activeTab === 'reviews'} onClick={() => setActiveTab('reviews')}>دیدگاه خریداران ({reviews.length.toLocaleString('fa-IR')})</TabButton>
          </div>

          <div className="min-h-52 p-6 md:p-8">
            {activeTab === 'description' && (
              <div role="tabpanel" className="max-w-4xl">
                <h2 className="text-xl font-black text-ink">توضیحات محصول</h2>
                {product.description ? <p className="mt-4 whitespace-pre-line text-sm leading-8 text-ink-soft">{product.description}</p> : <EmptyState title="توضیحی برای این محصول ثبت نشده" description="برای اطلاعات بیشتر می‌توانید با پشتیبانی فروشگاه تماس بگیرید." />}
              </div>
            )}
            {activeTab === 'specs' && (
              <div role="tabpanel">
                <h2 className="text-xl font-black text-ink">مشخصات</h2>
                {specifications.length ? <dl className="mt-5 grid max-w-3xl gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">{specifications.map(([label, value]) => <div key={label} className="flex justify-between gap-4 bg-white px-4 py-3 text-sm"><dt className="text-ink-muted">{label}</dt><dd className="font-bold text-ink">{value}</dd></div>)}</dl> : <EmptyState title="مشخصاتی ثبت نشده" description="اطلاعات تکمیلی این محصول به‌زودی اضافه می‌شود." />}
              </div>
            )}
            {activeTab === 'reviews' && (
              <div role="tabpanel">
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-ink">دیدگاه خریداران</h2><RatingDisplay rating={statistics?.average_rating || 0} count={statistics?.total_reviews || reviews.length} /></div>
                {reviews.length ? <div className="mt-5 grid gap-4 md:grid-cols-2">{reviews.map((review) => <article key={review.id} className="rounded-xl border border-line bg-cream-50 p-5"><RatingDisplay rating={review.rating} />{review.title && <h3 className="mt-3 font-black text-ink">{review.title}</h3>}<p className="mt-2 text-sm leading-7 text-ink-muted">{review.comment}</p><p className="mt-3 text-xs font-bold text-primary-700">{review.user?.full_name || 'یکی از خانواده‌ها'}</p></article>)}</div> : <EmptyState icon={<MessageCircle className="h-6 w-6" />} title="هنوز نظری ثبت نشده" description="اولین نفری باشید که تجربه این محصول را با خانواده‌ها به اشتراک می‌گذارد." />}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="mt-12 border-y border-line bg-cream-100 py-12">
        <div className="mx-auto max-w-[1380px] px-4 lg:px-8">
          <SectionHeader title="محصولات مرتبط" subtitle="انتخاب‌های دیگری که شاید دوست داشته باشید" align="start" action={<Link href="/products" className="text-sm font-bold text-primary-700">مشاهده همه ←</Link>} />
          <ProductCarousel products={similarProducts} isLoading={similarLoading} />
        </div>
      </section>
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" role="tab" aria-selected={active} onClick={onClick} className={`border-b-2 px-2 py-4 text-xs font-black transition sm:text-sm ${active ? 'border-primary-600 bg-white text-primary-700' : 'border-transparent text-ink-muted hover:text-ink'}`}>{children}</button>
}
