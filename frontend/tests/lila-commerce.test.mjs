import test from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../src/lib/lila/catalog.ts'
import { filterProducts, addCartItem, updateCartItem, cartTotals, sanitizeCart, normalizeSearch } from '../src/lib/lila/commerce.ts'

test('catalog has at least 24 unique products and local photography', () => {
  assert.ok(products.length >= 24)
  assert.equal(new Set(products.map(p => p.slug)).size, products.length)
  assert.ok(products.every(p => p.images.length >= 2 && p.images.every(i => i.startsWith('/images/lila/'))))
})
test('Persian search normalizes Arabic letters, digits and spacing', () => {
  assert.equal(normalizeSearch(' كيف ياسي ۱۲۳ '), 'کیف یاسی 123')
  assert.ok(filterProducts(products, { search: 'كيف دوشي' }).length > 0)
})
test('combined filters and sort return only matching products', () => {
  const result = filterProducts(products, { category: 'shoulder', color: 'lilac', max: '2000000', sort: 'price-asc' })
  assert.ok(result.length > 0)
  assert.ok(result.every(p => p.category === 'shoulder' && p.colors.some(c => c.id === 'lilac') && p.price <= 2000000))
  assert.deepEqual(result.map(p => p.price), result.map(p => p.price).sort((a,b) => a-b))
  assert.equal(filterProducts(products, { category: 'does-not-exist' }).length, 0)
  assert.equal(filterProducts(products, { search: 'ناموجودنامشخص' }).length, 0)
})
test('cart distinguishes variants and respects stock and integer quantity', () => {
  const p = products[0]
  const c = p.colors.find(c => c.stock > 0)
  let cart = addCartItem([], p, c.id, 2)
  cart = addCartItem(cart, p, c.id, 2)
  assert.equal(cart.length, 1)
  assert.equal(cart[0].quantity, Math.min(c.stock, 4))
  cart = addCartItem(cart, p, 'not-a-color', 1)
  assert.equal(cart.length, 1)
  cart = addCartItem(cart, p, c.id, 1.7)
  assert.equal(cart[0].quantity, Math.min(c.stock, 5))
  const another = p.colors.find(v => v.id !== c.id && v.stock > 0)
  cart = addCartItem(cart, p, another.id, 1)
  assert.equal(cart.length, 2)
  assert.equal(addCartItem([], p, c.id, -3).length, 0)
})
test('cart updates, removals and totals use real integer toman prices', () => {
  const p = products[0], c = p.colors.find(c => c.stock > 0)
  let cart = addCartItem([], p, c.id, 2)
  assert.equal(cartTotals(cart, products).subtotal, p.price * 2)
  cart = updateCartItem(cart, p.id, c.id, 100, products)
  assert.equal(cart[0].quantity, c.stock)
  assert.equal(updateCartItem(cart, p.id, c.id, 0, products).length, 0)
})
test('invalid persisted cart rows are discarded and stale stock is clamped', () => {
  const p=products[0], c=p.colors.find(c=>c.stock>0)
  const dirty=[{productId:p.id,colorId:c.id,quantity:999},{productId:'missing',colorId:'pink',quantity:1},{productId:p.id,colorId:c.id,quantity:-2},null]
  const result=sanitizeCart(dirty,products)
  assert.deepEqual(result,[{productId:p.id,colorId:c.id,quantity:c.stock}])
  assert.deepEqual(sanitizeCart('invalid',products),[])
})
