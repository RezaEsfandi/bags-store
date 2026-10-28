'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import ProductCardAdvanced, { type StoreProduct } from '@/components/product/ProductCardAdvanced'
import FilterSidebar, { ProductFilters } from '@/components/product/FilterSidebar'
import { Breadcrumbs, EmptyState, LoadingSkeleton, PageHeroBanner } from '@/components/store/StorePrimitives'
import { brandAPI, categoryAPI, colorAPI, productAPI, sizeAPI } from '@/lib/api/endpoints'
import { STORE_ASSETS } from '@/lib/storefront'

type SortOption = 'all' | 'newest' | 'price-low' | 'price-high' | 'popular'

function readFilters(searchParams: URLSearchParams): ProductFilters {
  const readList = (key: string) => searchParams.get(key)?.split(',').filter(Boolean) || []
  return {
    categories: readList('categories'),
    brands: readList('brands'),
    colors: readList('colors'),
    sizes: readList('sizes'),
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    inStockOnly: searchParams.get('inStockOnly') === 'true',
    onSale: searchParams.get('onSale') === 'true',
    search: searchParams.get('search') || undefined,
  }
}

function ProductsPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const paramsKey = searchParams.toString()
  const [filters, setFilters] = useState<ProductFilters>(() => readFilters(searchParams))
  const [sortBy, setSortBy] = useState<SortOption>((searchParams.get('sort') as SortOption) || 'all')
  const [page, setPage] = useState(1)
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)

  useEffect(() => {
    setFilters(readFilters(new URLSearchParams(paramsKey)))
    setSortBy((new URLSearchParams(paramsKey).get('sort') as SortOption) || 'all')
    setPage(1)
  }, [paramsKey])

  const { data: categoriesData } = useQuery({ queryKey: ['categories'], queryFn: async () => (await categoryAPI.list()).data })
  const { data: brandsData } = useQuery({ queryKey: ['brands'], queryFn: async () => (await brandAPI.list()).data })
  const { data: colorsData } = useQuery({ queryKey: ['colors'], queryFn: async () => (await colorAPI.list()).data })
  const { data: sizesData } = useQuery({ queryKey: ['sizes'], queryFn: async () => (await sizeAPI.list()).data })

  const categories = useMemo(() => categoriesData?.results || categoriesData || [], [categoriesData])
  const brands = useMemo(() => brandsData?.results || brandsData || [], [brandsData])
  const colors = useMemo(() => colorsData?.results || colorsData || [], [colorsData])
  const sizes = useMemo(() => sizesData?.results || sizesData || [], [sizesData])

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['products', filters, sortBy, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page }
      if (filters.categories?.length) params.category = filters.categories.join(',')
      if (filters.brands?.length) params.brand = filters.brands.join(',')
      if (filters.colors?.length) params.color = filters.colors.join(',')
      if (filters.sizes?.length) params.size = filters.sizes.join(',')
      if (filters.minPrice) params.min_price = filters.minPrice
      if (filters.maxPrice && filters.maxPrice < 5_000_000) params.max_price = filters.maxPrice
      if (filters.inStockOnly) params.in_stock = true
      if (filters.onSale) params.on_sale = true
      if (filters.search) params.search = filters.search
      if (sortBy === 'price-low') params.ordering = 'min_price'
      if (sortBy === 'price-high') params.ordering = '-min_price'
      if (sortBy === 'newest') params.ordering = '-created_at'
      if (sortBy === 'popular') params.ordering = '-sales_count'
      return (await productAPI.list(params)).data
    },
  })

  const products: StoreProduct[] = data?.results || data || []
  const productCount = typeof data?.count === 'number' ? data.count : products.length

  const writeUrl = useCallback((nextFilters: ProductFilters, nextSort: SortOption) => {
    const params = new URLSearchParams()
    const writeList = (key: string, value?: string[]) => { if (value?.length) params.set(key, value.join(',')) }
    writeList('categories', nextFilters.categories)
    writeList('brands', nextFilters.brands)
    writeList('colors', nextFilters.colors)
    writeList('sizes', nextFilters.sizes)
    if (nextFilters.minPrice) params.set('minPrice', String(nextFilters.minPrice))
    if (nextFilters.maxPrice && nextFilters.maxPrice < 5_000_000) params.set('maxPrice', String(nextFilters.maxPrice))
    if (nextFilters.inStockOnly) params.set('inStockOnly', 'true')
    if (nextFilters.onSale) params.set('onSale', 'true')
    if (nextFilters.search) params.set('search', nextFilters.search)
    if (nextSort !== 'all') params.set('sort', nextSort)
    router.replace(`/products${params.size ? `?${params.toString()}` : ''}`, { scroll: false })
  }, [router])

  const handleFilterChange = useCallback((nextFilters: ProductFilters) => {
    setFilters(nextFilters)
    setPage(1)
    writeUrl(nextFilters, sortBy)
  }, [sortBy, writeUrl])

  const handleSortChange = (value: SortOption) => {
    setSortBy(value)
    setPage(1)
    writeUrl(filters, value)
  }

  const activeFilterCount = [filters.categories, filters.brands, filters.colors, filters.sizes].reduce((sum, values) => sum + (values?.length || 0), 0) + Number(Boolean(filters.inStockOnly)) + Number(Boolean(filters.onSale))

  return (
    <div className="pb-6">
      <div className="mx-auto max-w-[1480px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'محصولات' }]} className="mb-4" />
        <PageHeroBanner
          image={STORE_ASSETS.homeHero}
          eyebrow="انتخابی برای هر قصه کودکانه"
          title="دنیای لباس‌های کوچولو"
          description="لباس‌هایی نرم، خوش‌دوخت و دوست‌داشتنی برای بازی، مهمانی و خواب‌های شیرین."
          className="min-h-48"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-store border border-line bg-cream-100 px-4 py-3">
          <div><h2 className="font-black text-ink">محصولات</h2><p className="mt-1 text-xs text-ink-muted">{productCount.toLocaleString('fa-IR')} انتخاب دوست‌داشتنی</p></div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="فیلتر محصولات" onClick={() => setIsMobileFilterOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-primary-700 lg:hidden"><SlidersHorizontal className="h-4 w-4" />فیلترها{activeFilterCount > 0 && <span className="rounded-full bg-primary-600 px-1.5 text-white">{activeFilterCount.toLocaleString('fa-IR')}</span>}</button>
            <label className="flex items-center gap-2 text-xs text-ink-muted">مرتب‌سازی:
              <select value={sortBy} onChange={(event) => handleSortChange(event.target.value as SortOption)} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-ink outline-none focus:border-primary-500">
                <option value="all">پیشنهادی</option><option value="newest">جدیدترین</option><option value="popular">پرفروش‌ترین</option><option value="price-low">ارزان‌ترین</option><option value="price-high">گران‌ترین</option>
              </select>
            </label>
          </div>
        </div>

        {(activeFilterCount > 0 || filters.search) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {filters.search && <span className="rounded-full border border-line bg-white px-3 py-1.5">جستجو: {filters.search}</span>}
            <button type="button" onClick={() => handleFilterChange({ search: filters.search })} className="inline-flex items-center gap-1 rounded-full text-primary-700"><X className="h-3.5 w-3.5" />پاک‌کردن فیلترها</button>
          </div>
        )}

        <div className="mt-4 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <FilterSidebar categories={categories} brands={brands} colors={colors} sizes={sizes} filters={filters} onFilterChange={handleFilterChange} isMobileOpen={isMobileFilterOpen} onMobileClose={() => setIsMobileFilterOpen(false)} />
          <main>
            {isLoading ? <LoadingSkeleton count={8} /> : error ? (
              <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="بارگذاری محصولات انجام نشد" description="ارتباط با فروشگاه برقرار نشد. لطفاً دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button>} />
            ) : products.length === 0 ? (
              <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="محصولی با این فیلترها پیدا نشد" description="فیلترها را کمی تغییر دهید تا انتخاب‌های بیشتری ببینید." action={<button type="button" onClick={() => handleFilterChange({})} className="rounded-xl border border-primary-400 px-5 py-2.5 text-sm font-bold text-primary-700">نمایش همه محصولات</button>} />
            ) : (
              <>
                <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 ${isFetching ? 'opacity-60' : ''}`} aria-busy={isFetching}>
                  {products.map((product) => <ProductCardAdvanced key={product.id} product={product} />)}
                </div>
                {(data?.next || data?.previous) && (
                  <div className="mt-7 flex justify-center gap-2">
                    <button type="button" disabled={!data?.previous || isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-bold disabled:opacity-40">قبلی</button>
                    <span className="grid min-w-10 place-items-center rounded-lg bg-primary-600 px-3 text-sm font-bold text-white">{page.toLocaleString('fa-IR')}</span>
                    <button type="button" disabled={!data?.next || isFetching} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-bold disabled:opacity-40">بعدی</button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

export default function ProductsPage() {
  return <Suspense fallback={<div className="mx-auto max-w-[1480px] px-4 py-10 lg:px-8"><LoadingSkeleton count={8} /></div>}><ProductsPageContent /></Suspense>
}
