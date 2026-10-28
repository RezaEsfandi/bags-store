import type { CartItem, CatalogFilters, Product } from './types'

export function normalizeSearch(value: string) {
  return value
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
export function filterProducts(products: Product[], filters: CatalogFilters) {
  const min = Number(filters.min),
    max = Number(filters.max)
  const result = products.filter(
    (p) =>
      (!filters.search ||
        normalizeSearch(`${p.name} ${p.description} ${p.material}`).includes(
          normalizeSearch(filters.search),
        )) &&
      (!filters.category || p.category === filters.category) &&
      (!filters.color || p.colors.some((c) => (c.filterId||c.id) === filters.color)) &&
      (!filters.material || p.material === filters.material) &&
      (!filters.min || !Number.isFinite(min) || p.price >= min) &&
      (!filters.max || !Number.isFinite(max) || p.price <= max) &&
      (filters.collection !== 'new' || p.isNew) &&
      (filters.collection !== 'trending' || p.trending) &&
      (filters.collection !== 'sale' || !!p.originalPrice),
  )
  return result.sort((a, b) =>
    filters.sort === 'price-asc'
      ? a.price - b.price
      : filters.sort === 'price-desc'
        ? b.price - a.price
        : filters.sort === 'popular'
          ? Number(b.trending) - Number(a.trending) || b.createdAt - a.createdAt
          : b.createdAt - a.createdAt,
  )
}
export function addCartItem(
  cart: CartItem[],
  product: Product,
  colorId: string,
  quantity: number,
): CartItem[] {
  const color = product.colors.find((c) => c.id === colorId)
  if (!color || color.stock < 1 || !Number.isFinite(quantity) || quantity < 1)
    return cart
  const existing = cart.find(
    (i) => i.productId === product.id && i.colorId === colorId,
  )
  const next = {
    productId: product.id,
    colorId,
    quantity: Math.min(
      color.stock,
      (existing?.quantity || 0) + Math.floor(quantity),
    ),
  }
  return existing
    ? cart.map((i) => (i === existing ? next : i))
    : [...cart, next]
}
export function updateCartItem(
  cart: CartItem[],
  productId: string,
  colorId: string,
  quantity: number,
  products: Product[],
) {
  const rest = cart.filter(
    (i) => i.productId !== productId || i.colorId !== colorId,
  )
  const product = products.find((p) => p.id === productId)
  if (!product || quantity <= 0) return rest
  const current = cart.find(
    (i) => i.productId === productId && i.colorId === colorId,
  )
  if (!current) return cart
  return addCartItem(rest, product, colorId, quantity)
}
export function sanitizeCart(value: unknown, products: Product[]): CartItem[] {
  if (!Array.isArray(value)) return []
  return value.reduce<CartItem[]>((cart, row) => {
    if (!row || typeof row !== 'object') return cart
    const product = products.find((p) => p.id === row.productId)
    if (
      !product ||
      cart.some(
        (i) => i.productId === row.productId && i.colorId === row.colorId,
      )
    )
      return cart
    return addCartItem(cart, product, row.colorId, row.quantity)
  }, [])
}
export function cartTotals(cart: CartItem[], products: Product[]) {
  const valid = cart.filter(item=>Number.isInteger(item.quantity)&&item.quantity>0)
  return valid.reduce(
    (total, item) => {
      const product = products.find((p) => p.id === item.productId)
      const color = product?.colors.find(c=>c.id===item.colorId)
      const price=color?.price??product?.price??item.snapshot?.price
      if(price===undefined)return total
      const original=color?.originalPrice??product?.originalPrice??price
      return {
        subtotal: total.subtotal + price * item.quantity,
        count: total.count + item.quantity,
        savings:
          total.savings +
          Math.max(0,original-price) *
            item.quantity,
      }
    },
    { subtotal: 0, count: 0, savings: 0 },
  )
}
