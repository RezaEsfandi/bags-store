import type { Product } from './types'

function webUrl(value: string, origin: string): string | undefined {
  try {
    const url = new URL(value, origin)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined
    return url.href
  } catch { return undefined }
}

/** Public catalog prices are toman. Schema uses ISO 4217 IRR (rial). */
export function productStructuredData(product: Product, site: string, shopName: string) {
  const origin = new URL(site).origin
  const url = `${origin}/shop/${encodeURIComponent(product.slug)}`
  const offers = product.colors.flatMap(variant => {
    const price = variant.price ?? product.price
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(price * 10)) return []
    return [{
      '@type': 'Offer',
      '@id': `${url}#${encodeURIComponent(variant.id)}`,
      url,
      name: [product.name, variant.name, variant.size].filter(Boolean).join(' — '),
      priceCurrency: 'IRR',
      price: price * 10,
      availability: `https://schema.org/${variant.stock > 0 ? 'InStock' : 'OutOfStock'}`,
      seller: { '@type': 'Organization', name: shopName },
    }]
  })
  const crumbs = [
    { name: 'خانه', item: `${origin}/` },
    { name: 'فروشگاه', item: `${origin}/shop` },
    ...(product.category && product.categoryName ? [{ name: product.categoryName, item: `${origin}/category/${encodeURIComponent(product.category)}` }] : []),
    { name: product.name, item: url },
  ]
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product', '@id': `${url}#product`, url,
        name: product.name, description: product.description,
        image: product.images.flatMap(image => { const value = webUrl(image, origin); return value ? [value] : [] }),
        ...(product.categoryName ? { category: product.categoryName } : {}),
        ...(product.material ? { material: product.material } : {}),
        ...(offers.length ? { offers } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
      },
    ],
  }
}

export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}
