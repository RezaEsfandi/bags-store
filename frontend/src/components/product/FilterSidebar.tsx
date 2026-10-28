'use client'

import { useEffect, useState } from 'react'
import { Check, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { formatPrice } from '@/lib/storefront'

export type ProductFilters = {
  categories?: string[]
  brands?: string[]
  colors?: string[]
  sizes?: string[]
  minPrice?: number
  maxPrice?: number
  inStockOnly?: boolean
  onSale?: boolean
  search?: string
}

type TaxonomyItem = { id?: number; name: string; slug?: string; hex_code?: string }

type FilterSidebarProps = {
  categories: TaxonomyItem[]
  brands: TaxonomyItem[]
  colors: TaxonomyItem[]
  sizes: TaxonomyItem[]
  filters?: ProductFilters
  onFilterChange: (filters: ProductFilters) => void
  isMobileOpen: boolean
  onMobileClose: () => void
}

const DEFAULT_MAX_PRICE = 5_000_000

export default function FilterSidebar(props: FilterSidebarProps) {
  const { categories, brands, colors, sizes, filters, onFilterChange, isMobileOpen, onMobileClose } = props
  const [draft, setDraft] = useState<ProductFilters>(filters || {})

  useEffect(() => setDraft(filters || {}), [filters])

  const toggle = (key: 'categories' | 'brands' | 'colors' | 'sizes', value: string) => {
    setDraft((current) => {
      const values = current[key] || []
      return { ...current, [key]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value] }
    })
  }

  const clearFilters = () => setDraft({})
  const applyFilters = () => {
    onFilterChange(draft)
    onMobileClose()
  }

  const content = (
    <div className="flex h-full min-h-0 flex-col bg-cream-50">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 font-black text-ink"><SlidersHorizontal className="h-5 w-5" />فیلترها</h2>
        <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs font-bold text-primary-700"><RotateCcw className="h-3.5 w-3.5" />پاک‌کردن</button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <FilterChecklist title="دسته‌بندی" items={categories} selected={draft.categories || []} valueFor={(item) => item.slug || item.name} onToggle={(value) => toggle('categories', value)} />
        {brands.length > 0 && <FilterChecklist title="برند" items={brands} selected={draft.brands || []} valueFor={(item) => item.slug || item.name} onToggle={(value) => toggle('brands', value)} />}

        {colors.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-black text-ink">رنگ</h3>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((color) => {
                const active = (draft.colors || []).includes(color.name)
                return (
                  <button key={color.id || color.name} type="button" title={color.name} aria-label={color.name} aria-pressed={active} onClick={() => toggle('colors', color.name)} className={`relative grid h-8 w-8 place-items-center rounded-full border-2 border-white shadow-sm ring-1 ${active ? 'ring-primary-600' : 'ring-line'}`} style={{ backgroundColor: color.hex_code || '#e9ded2' }}>
                    {active && <Check className="h-4 w-4 text-white drop-shadow" />}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {sizes.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-black text-ink">سایز</h3>
            <div className="grid grid-cols-2 gap-2">
              {sizes.map((size) => {
                const active = (draft.sizes || []).includes(size.name)
                return <button key={size.id || size.name} type="button" aria-pressed={active} onClick={() => toggle('sizes', size.name)} className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${active ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-line bg-white text-ink-muted hover:border-primary-300'}`}>{size.name}</button>
              })}
            </div>
          </section>
        )}

        <section>
          <h3 className="mb-3 text-sm font-black text-ink">محدوده قیمت</h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] text-ink-muted">از
              <input type="number" min={0} value={draft.minPrice ?? 0} onChange={(event) => setDraft((current) => ({ ...current, minPrice: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink outline-none focus:border-primary-500" />
            </label>
            <label className="text-[10px] text-ink-muted">تا
              <input type="number" min={0} value={draft.maxPrice ?? DEFAULT_MAX_PRICE} onChange={(event) => setDraft((current) => ({ ...current, maxPrice: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink outline-none focus:border-primary-500" />
            </label>
          </div>
          <p className="mt-2 text-[10px] text-ink-muted">{formatPrice(draft.minPrice || 0)} تا {formatPrice(draft.maxPrice ?? DEFAULT_MAX_PRICE)}</p>
        </section>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white p-3 text-sm font-bold text-ink-soft">
          <input type="checkbox" checked={Boolean(draft.inStockOnly)} onChange={(event) => setDraft((current) => ({ ...current, inStockOnly: event.target.checked }))} className="h-4 w-4 accent-primary-600" />
          فقط کالاهای موجود
        </label>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white p-3 text-sm font-bold text-ink-soft">
          <input type="checkbox" checked={Boolean(draft.onSale)} onChange={(event) => setDraft((current) => ({ ...current, onSale: event.target.checked }))} className="h-4 w-4 accent-primary-600" />
          فقط فروش ویژه
        </label>
      </div>

      <div className="shrink-0 border-t border-line p-4">
        <button type="button" onClick={applyFilters} className="w-full rounded-xl bg-primary-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-500">اعمال فیلترها</button>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden h-[calc(100vh-12rem)] overflow-hidden rounded-store border border-line bg-cream-50 lg:sticky lg:top-40 lg:block">{content}</aside>
      {isMobileOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button type="button" aria-label="بستن فیلتر محصولات" onClick={onMobileClose} className="absolute inset-0 bg-ink/25" />
          <aside role="dialog" aria-modal="true" aria-label="فیلتر محصولات" className="absolute inset-y-0 right-0 w-[min(92vw,390px)] overflow-hidden bg-cream-50 shadow-soft">
            <button type="button" aria-label="بستن فیلتر محصولات" onClick={onMobileClose} className="absolute left-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full bg-white text-primary-700 shadow-sm"><X className="h-4 w-4" /></button>
            {content}
          </aside>
        </div>
      )}
    </>
  )
}

function FilterChecklist({ title, items, selected, valueFor, onToggle }: { title: string; items: TaxonomyItem[]; selected: string[]; valueFor: (item: TaxonomyItem) => string; onToggle: (value: string) => void }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-black text-ink">{title}</h3>
      <div className="space-y-2.5">
        {items.map((item) => {
          const value = valueFor(item)
          return (
            <label key={item.id || value} className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted transition hover:text-ink">
              <input type="checkbox" aria-label={item.name} checked={selected.includes(value)} onChange={() => onToggle(value)} className="h-4 w-4 rounded accent-primary-600" />
              <span>{item.name}</span>
            </label>
          )
        })}
      </div>
    </section>
  )
}
