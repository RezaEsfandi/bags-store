'use client'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, SlidersHorizontal, X, ChevronLeft } from 'lucide-react'
import { useState, useTransition, useEffect, useRef } from 'react'
import { useCatalog,CatalogStatus } from './CatalogProvider'
import { filterProducts } from '@/lib/lila/commerce'
import type { CatalogFilters, Product } from '@/lib/lila/types'
import { Dialog } from '@/components/ui/dialog'
import { ProductGrid, EmptyState } from './ProductCard'

const labels: Record<string, string> = {
  search: 'جستجو',
  category: 'دسته',
  color: 'رنگ',
  material: 'جنس',
  min: 'از قیمت',
  max: 'تا قیمت',
  collection: 'کالکشن',
}

function CatalogResults({ products }: { products: Product[] }) {
  const [count, setCount] = useState(12)
  const grid = useRef<HTMLDivElement>(null)
  const focusIndex = useRef<number | null>(null)
  useEffect(() => {
    if (focusIndex.current !== null) {
      grid.current?.querySelectorAll<HTMLAnchorElement>('.product-image-link')[focusIndex.current]?.focus()
      focusIndex.current = null
    }
  }, [count])
  return <div ref={grid}>
    <ProductGrid products={products.slice(0, count)} className="catalog-product-grid" priorityCount={2} />
    <div className="catalog-load-more">
      <p role="status">نمایش {Math.min(count, products.length).toLocaleString('fa-IR')} از {products.length.toLocaleString('fa-IR')} کیف</p>
      {count < products.length && <button className="lila-button button-outline" onClick={() => { focusIndex.current = count; setCount(value => value + 12) }}>نمایش کیف‌های بیشتر</button>}
    </div>
  </div>
}
export function Catalog({ fixedCategory }: { fixedCategory?: string }) {
  const {products,categories,colors:palette,status}=useCatalog()
  const params = useSearchParams(),
    router = useRouter(),
    pathname = usePathname(),
    [mobile, setMobile] = useState(false),
    [pending, startTransition] = useTransition()
  const urlQuery = params.toString()
  const [query, setQuery] = useState(urlQuery)
  const latestQuery = useRef(urlQuery)
  useEffect(() => {
    if (!pending) {
      latestQuery.current = urlQuery
      setQuery(urlQuery)
    }
  }, [urlQuery, pending])
  const currentParams = new URLSearchParams(query)
  const filters: CatalogFilters = {
    search: currentParams.get('search') || '',
    category:
      fixedCategory ||
      currentParams.get('category') ||
      currentParams.get('categories') ||
      '',
    color: currentParams.get('color') || '',
    material: currentParams.get('material') || '',
    min: currentParams.get('min') || '',
    max: currentParams.get('max') || '',
    collection: currentParams.get('collection') || '',
    sort: currentParams.get('sort') || 'newest',
  }
  const matches = filterProducts(products, filters),
    active = Object.entries(filters).filter(
      ([k, v]) => v && k !== 'sort' && !(k === 'category' && fixedCategory),
    )
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(latestQuery.current)
    if (next.has('categories') && !next.has('category'))
      next.set('category', next.get('categories')!)
    next.delete('categories')
    if (value) next.set(key, value)
    else next.delete(key)
    latestQuery.current = next.toString()
    setQuery(latestQuery.current)
    startTransition(() =>
      router.replace(`${pathname}${next.size ? '?' + next.toString() : ''}`, {
        scroll: false,
      }),
    )
  }
  const clear = () => {
    latestQuery.current = ''
    setQuery('')
    startTransition(() => router.replace(pathname, { scroll: false }))
  }
  const category = categories.find((c) => c.id === filters.category),
    heading =
      category?.name ||
      (filters.collection === 'new'
        ? 'تازه‌رسیده‌های لیلا'
        : filters.collection === 'trending'
          ? 'ترندهای این روزا'
          : filters.collection === 'sale'
            ? 'قیمت‌های شیرین'
            : 'کیفت رو پیدا کن')
  const controls = (prefix: string) => (
    <div className="catalog-filter-fields">
      <div className="filter-heading">
        <h2>یه انتخاب مخصوص تو</h2>
        <button type="button" onClick={clear}>
          پاک کردن
        </button>
      </div>
      {!fixedCategory && (
        <fieldset>
          <legend>مدل کیفت</legend>
          <label className="filter-radio">
            <input
              type="radio"
              name={`${prefix}-category`}
              checked={!filters.category}
              onChange={() => update('category', '')}
            />
            همهٔ کیف‌ها
          </label>
          {categories.map((c) => (
            <label key={c.id} className="filter-radio">
              <input
                type="radio"
                name={`${prefix}-category`}
                checked={filters.category === c.id}
                onChange={() => update('category', c.id)}
              />
              {c.name}
              <small>
                {products
                  .filter((p) => p.category === c.id)
                  .length.toLocaleString('fa-IR')}
              </small>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>رنگ مورد علاقه‌ات</legend>
        <div className="filter-colors">
          {palette.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={filters.color === c.id}
              aria-label={`فیلتر رنگ ${c.name}`}
              onClick={() =>
                update('color', filters.color === c.id ? '' : c.id)
              }
              className={filters.color === c.id ? 'selected' : ''}
            >
              <span style={{ background: c.hex }} />
              {c.name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>
          بازهٔ قیمت <small>(تومان)</small>
        </legend>
        <div className="price-filter">
          <label>
            <span>از</span>
            <input
              aria-label="حداقل قیمت"
              type="number"
              min="0"
              step="10000"
              inputMode="numeric"
              placeholder="۰"
              value={filters.min}
              onChange={(e) => update('min', e.target.value)}
            />
          </label>
          <label>
            <span>تا</span>
            <input
              aria-label="حداکثر قیمت"
              type="number"
              min="0"
              step="10000"
              inputMode="numeric"
              placeholder="۲٬۰۰۰٬۰۰۰"
              value={filters.max}
              onChange={(e) => update('max', e.target.value)}
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>جنس کیف</legend>
        <select
          value={filters.material}
          onChange={(e) => update('material', e.target.value)}
          aria-label="جنس کیف"
        >
          <option value="">همهٔ جنس‌ها</option>
          {Array.from(new Set(products.map((p) => p.material))).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </fieldset>
    </div>
  )
  return (
    <div className="container-lila page-container">
      <CatalogStatus/>
      <div className="breadcrumb">
        <Link href="/">خانه</Link>
        <ChevronLeft size={12} />
        <span>فروشگاه</span>
        {category && (
          <>
            <ChevronLeft size={12} />
            <span>{category.name}</span>
          </>
        )}
      </div>
      <div className="page-heading catalog-heading">
        <div>
          <h1>{heading}</h1>
          <p>برای هر روز، هر استایل و هر نسخه از تو.</p>
        </div>
        <span className="catalog-count" aria-live="polite">
          {matches.length.toLocaleString('fa-IR')} انتخاب دوست‌داشتنی
        </span>
      </div>
      <div className="catalog-layout">
        <aside className="catalog-sidebar" aria-label="فیلتر محصولات">
          {controls('desktop')}
        </aside>
        <div className="catalog-results">
          <div className="catalog-toolbar">
            <form
              className="catalog-search"
              onSubmit={(e) => {
                e.preventDefault()
                update(
                  'search',
                  new FormData(e.currentTarget).get('search')?.toString() || '',
                )
              }}
            >
              <Search size={18} />
              <input
                key={filters.search}
                name="search"
                defaultValue={filters.search}
                placeholder="اسم کیفت رو جستجو کن…"
                aria-label="جستجو در فروشگاه"
              />
              <button aria-label="جستجوی محصولات" type="submit">
                <ChevronLeft size={18} />
              </button>
            </form>
            <button className="filter-toggle" onClick={() => setMobile(true)}>
              <SlidersHorizontal size={17} />
              فیلترها
              {active.length > 0 && (
                <span>{active.length.toLocaleString('fa-IR')}</span>
              )}
            </button>
            <select
              aria-label="مرتب‌سازی"
              value={filters.sort}
              onChange={(e) => update('sort', e.target.value)}
            >
              <option value="newest">جدیدترین‌ها</option>
              <option value="popular">محبوب‌ترین‌ها</option>
              <option value="price-asc">ارزان‌ترین‌ها</option>
              <option value="price-desc">گران‌ترین‌ها</option>
            </select>
          </div>
          {active.length > 0 && (
            <div className="active-filters">
              {active.map(([key, value]) => (
                <button key={key} onClick={() => update(key, '')}>
                  {labels[key]}:{' '}
                  {key === 'category'
                    ? categories.find((c) => c.id === value)?.name || value
                    : key === 'color'
                      ? palette.find((c) => c.id === value)?.name || value
                      : key === 'collection'
                        ? { new: 'جدید', trending: 'ترند', sale: 'حراج' }[
                            value
                          ] || value
                        : value}
                  <X size={12} />
                </button>
              ))}
              <button className="clear-filters" onClick={clear}>
                پاک کردن همه
              </button>
            </div>
          )}
          <div className={pending ? 'catalog-pending' : ''} aria-busy={pending||status==='loading'}>
            {matches.length ? (
              <CatalogResults key={query} products={matches} />
            ) : (
              <div className="catalog-empty">
                <EmptyState
                  title="هنوز پیداش نکردیم"
                  description="فیلترها رو کمتر کن یا با یه اسم دیگه جستجو کن."
                  icon="⌕"
                />
                <button className="lila-button button-outline" onClick={clear}>
                  پاک کردن فیلترها
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <Dialog
        open={mobile}
        onOpenChange={setMobile}
        title="کیف دلخواهت رو انتخاب کن"
        drawer
        className="filter-drawer"
      >
        {controls('mobile')}
        <button
          className="lila-button button-primary full-width filter-done"
          onClick={() => setMobile(false)}
        >
          دیدن {matches.length.toLocaleString('fa-IR')} کیف
        </button>
      </Dialog>
    </div>
  )
}
