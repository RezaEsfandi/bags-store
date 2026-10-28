'use client'

import { Suspense, useState, useEffect, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { productAPI, categoryAPI, brandAPI, colorAPI, sizeAPI } from '@/lib/api/endpoints'
import FilterSidebar from '@/components/product/FilterSidebar'
import ProductCardAdvanced from '@/components/product/ProductCardAdvanced'
import QuickViewModal from '@/components/product/QuickViewModal'
import { PackageSearch, SlidersHorizontal } from 'lucide-react'
import { Breadcrumbs, EmptyState, LoadingSkeleton, PageHeroBanner } from '@/components/store/StorePrimitives'
import { STORE_ASSETS } from '@/lib/storefront'

function AdvancedProductsPageContent() {
  const searchParams = useSearchParams()
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState<any>(null)
  const [filters, setFilters] = useState<any>({})
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [allProducts, setAllProducts] = useState<any[]>([])

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await categoryAPI.list()
      return response.data
    },
  })
  const categories = useMemo(() => categoriesData?.results || categoriesData || [], [categoriesData])

  // Fetch brands
  const { data: brandsData } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const response = await brandAPI.list()
      return response.data
    },
  })
  const brands = useMemo(() => brandsData?.results || brandsData || [], [brandsData])

  const { data: colorsData } = useQuery({
    queryKey: ['colors'],
    queryFn: async () => (await colorAPI.list()).data,
  })
  const colors = useMemo(() => colorsData?.results || colorsData || [], [colorsData])

  const { data: sizesData } = useQuery({
    queryKey: ['sizes'],
    queryFn: async () => (await sizeAPI.list()).data,
  })
  const sizes = useMemo(() => sizesData?.results || sizesData || [], [sizesData])

  // Fetch products
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['products', filters, sortBy, page],
    queryFn: async () => {
      const params: any = {
        page,
        ordering: sortBy === 'price_asc' ? 'min_price' : sortBy === 'price_desc' ? '-min_price' : sortBy === 'popular' ? '-sales_count' : '-created_at'
      }
      
      if (filters.categories?.length) params.category = filters.categories.join(',')
      if (filters.brands?.length) params.brand = filters.brands.join(',')
      if (filters.colors?.length) params.color = filters.colors.join(',')
      if (filters.sizes?.length) params.size = filters.sizes.join(',')
      if (filters.minPrice) params.min_price = filters.minPrice
      if (filters.maxPrice) params.max_price = filters.maxPrice
      if (filters.inStockOnly) params.in_stock = true
      if (filters.onSale) params.on_sale = true
      
      const response = await productAPI.list(params)
      return response.data
    },
  })

  const products = useMemo(() => data?.results || data || [], [data])
  const hasMore = data?.next != null

  // Accumulate products for infinite scroll
  useEffect(() => {
    if (page === 1) {
      setAllProducts(products)
    } else {
      setAllProducts(prev => [...prev, ...products])
    }
  }, [products, page])

  const handleFilterChange = useCallback((newFilters: any) => {
    setFilters(newFilters)
    setPage(1)
    setAllProducts([])
  }, [])

  const handleLoadMore = () => {
    setPage(prev => prev + 1)
  }

  // Breadcrumbs
  const categoryId = searchParams.get('category')
  const currentCategory = categories.find((c: any) => String(c.id) === categoryId)

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-[1480px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'محصولات', href: '/products' }, ...(currentCategory ? [{ label: currentCategory.name }] : [{ label: 'انتخاب پیشرفته' }])]} className="mb-4" />
        <PageHeroBanner image={STORE_ASSETS.seasonal} eyebrow="فیلتر دقیق برای انتخابی ساده" title="انتخاب پیشرفته کوچولوها" description="محصولات را با دسته، برند، رنگ، سایز و محدوده قیمت دلخواه کنار هم ببینید." className="min-h-48" />

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-store border border-line bg-cream-100 px-4 py-4">
          <div>
            <h2 className="text-xl font-black text-ink">
              {currentCategory?.name || 'همه محصولات'}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {allProducts.length.toLocaleString('fa-IR')} محصول یافت شد
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" aria-label="فیلتر محصولات" onClick={() => setIsMobileFilterOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-primary-700 lg:hidden"><SlidersHorizontal className="h-4 w-4" />فیلترها</button>
            <label className="flex items-center gap-2 text-xs text-ink-muted">مرتب‌سازی:
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-ink outline-none focus:border-primary-500"
            >
              <option value="newest">جدیدترین</option>
              <option value="price_asc">قیمت: کم به زیاد</option>
              <option value="price_desc">قیمت: زیاد به کم</option>
              <option value="popular">محبوب‌ترین</option>
            </select>
            </label>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <FilterSidebar
            categories={categories}
            brands={brands}
            colors={colors}
            sizes={sizes}
            filters={filters}
            onFilterChange={handleFilterChange}
            isMobileOpen={isMobileFilterOpen}
            onMobileClose={() => setIsMobileFilterOpen(false)}
          />

          <main className="min-w-0">
            {isLoading && page === 1 ? (
              <LoadingSkeleton count={6} />
            ) : error ? (
              <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="بارگذاری محصولات انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button>} />
            ) : allProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {allProducts.map((product: any) => (
                    <ProductCardAdvanced
                      key={product.id}
                      product={product}
                      onQuickView={setQuickViewProduct}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={isLoading}
                      className="rounded-xl bg-primary-600 px-7 py-3 text-sm font-bold text-white transition hover:bg-primary-500 disabled:opacity-50"
                    >
                      {isLoading ? 'در حال بارگذاری...' : 'مشاهده بیشتر'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="محصولی با این فیلترها پیدا نشد" description="فیلترها را تغییر دهید تا انتخاب‌های بیشتری ببینید." />
            )}
          </main>
        </div>
      </div>
      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  )
}

export default function AdvancedProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1480px] px-4 py-10 lg:px-8"><LoadingSkeleton count={8} /></div>}>
      <AdvancedProductsPageContent />
    </Suspense>
  )
}
