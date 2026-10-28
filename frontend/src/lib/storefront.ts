export type StoreNavItem = {
  label: string
  href: string
  accent?: boolean
}

export const STORE_NAV_ITEMS: StoreNavItem[] = [
  { label: 'نوزادی', href: '/products?categories=baby' },
  { label: 'دخترانه', href: '/products?categories=girls' },
  { label: 'پسرانه', href: '/products?categories=boys' },
  { label: 'خواب و راحتی', href: '/products?categories=sleepwear' },
  { label: 'لباس مجلسی', href: '/products?categories=girls-dress' },
  { label: 'اکسسوری کودک', href: '/products?categories=accessories' },
  { label: 'جدیدها', href: '/products?sort=newest' },
  { label: 'فروش ویژه', href: '/products?onSale=true', accent: true },
]

export const STORE_ASSETS = {
  homeHero: '/images/storefront/home-hero.png',
  girls: '/images/storefront/category-girls.png',
  boys: '/images/storefront/category-boys.png',
  baby: '/images/storefront/category-baby.png',
  sleepwear: '/images/storefront/category-sleepwear.png',
  seasonal: '/images/storefront/seasonal-collection.png',
  success: '/images/storefront/order-success.png',
} as const

export function formatPrice(value: number | string): string {
  const numericValue = typeof value === 'number' ? value : Number(value)
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0
  return `${safeValue.toLocaleString('fa-IR')} تومان`
}

export function resolveMediaUrl(value?: string | null): string {
  if (!value) return '/placeholder-product.svg'
  if (value.startsWith('/media/')) return `${new URL(process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1').origin}${value}`
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) return value
  return `/${value.replace(/^\/+/, '')}`
}

type CartResponseItem = { id?: number | string; variant?: { id?: number | string } | number | string }

export function findCartItemId(data: unknown, variantId: number): number | undefined {
  if (!data || typeof data !== 'object') return undefined
  const payload = data as { id?: number | string; variant?: { id?: number | string } | number | string; items?: CartResponseItem[] }
  const directVariantId = typeof payload.variant === 'object' ? payload.variant?.id : payload.variant
  const item = directVariantId !== undefined && Number(directVariantId) === variantId
    ? payload
    : payload.items?.find((candidate) => {
        const candidateVariantId = typeof candidate.variant === 'object' ? candidate.variant?.id : candidate.variant
        return Number(candidateVariantId) === variantId
      })
  const itemId = Number(item?.id)
  return Number.isInteger(itemId) && itemId > 0 ? itemId : undefined
}
