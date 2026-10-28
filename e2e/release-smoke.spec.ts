import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { readFileSync } from 'node:fs'

const publishedDefaults = JSON.parse(readFileSync('backend/accounts/storefront_defaults.json', 'utf8'))

const storefront = (process.env.E2E_STOREFRONT_URL || 'http://localhost:3000').replace(/\/$/, '')
const admin = (process.env.E2E_ADMIN_URL || 'http://127.0.0.1:3002').replace(/\/$/, '')

const product = {
  id: 101,
  name: 'پیراهن گلدار دخترانه',
  slug: 'floral-girls-dress',
  short_description: 'پیراهن لطیف برای روزهای آفتابی',
  description: 'پارچه پنبه‌ای و دوخت نرم برای بازی و مهمانی.',
  category: { id: 2, name: 'دخترانه', slug: 'girls', parent: null },
  brand: { id: 1, name: 'کوچولو', slug: 'koochoolo' },
  primary_image: { id: 11, image: '/placeholder-product.svg', alt_text: 'پیراهن گلدار', is_primary: true },
  images: [
    { id: 11, image: '/placeholder-product.svg', alt_text: 'نمای روبه‌روی پیراهن', is_primary: true },
    { id: 12, image: '/images/storefront/category-girls.png', alt_text: 'جزئیات پارچه پیراهن', is_primary: false },
  ],
  min_price: 698000,
  max_price: 698000,
  price: 698000,
  default_variant_id: 201,
  stock: 8,
  total_stock: 8,
  variants_count: 1,
  sales_count: 42,
  views_count: 310,
  is_featured: true,
  is_active: true,
  created_at: '2026-09-20T10:00:00Z',
  rating: 4.8,
  reviews_count: 24,
  age_group: '۳ تا ۶ سال',
  gender: 'girls',
  colors: [{ name: 'صورتی', hex_code: '#e6a0a4' }],
  variants: [{ id: 201, sku: 'DRESS-PINK-34', size: { id: 1, name: '۳ تا ۴ سال', order: 10 }, color: { id: 1, name: 'صورتی', hex_code: '#e6a0a4' }, price: 698000, stock: 4, available_stock: 4, is_in_stock: true, is_active: true }],
  available_sizes: [{ id: 1, name: '۳ تا ۴ سال' }],
  available_colors: [{ id: 1, name: 'صورتی', hex_code: '#e6a0a4' }],
}

const order = {
  id: 42,
  order_number: 'KC-1403-0042',
  status: 'paid',
  subtotal: 698000,
  shipping_cost: 0,
  discount: 0,
  total: 698000,
  total_amount: 698000,
  items_count: 1,
  created_at: '2026-09-24T10:00:00Z',
  shipping_full_name: 'مریم احمدی',
  shipping_mobile: '09120000000',
  shipping_province: 'تهران',
  shipping_city: 'تهران',
  shipping_address: 'خیابان بهار، پلاک ۱۲',
  shipping_postal_code: '1234567890',
  items: [{ id: 1, product_id: 101, product_slug: product.slug, product_name: product.name, product_image: '/placeholder-product.svg', variant_size: '۳ تا ۴ سال', variant_color: 'صورتی', price: 698000, quantity: 1 }],
}

async function seedAuthenticatedShopper(page: Page) {
  await page.addInitScript(() => {
    const user = { id: 7, mobile: '09120000000', full_name: 'مریم احمدی', email: 'maryam@example.com' }
    localStorage.setItem('access_token', 'e2e-access-token')
    localStorage.setItem('auth_user', JSON.stringify(user))
    localStorage.setItem('auth-storage', JSON.stringify({ state: { user, isAuthenticated: true }, version: 0 }))
    localStorage.setItem('cart-storage', JSON.stringify({
      state: {
        items: [{ id: 51, variantId: 201, slug: 'floral-girls-dress', productName: 'پیراهن گلدار دخترانه', name: 'پیراهن گلدار دخترانه', price: 698000, quantity: 1, image: '/placeholder-product.svg', size: '۳ تا ۴ سال', color: 'صورتی' }],
        totalItems: 1,
        totalPrice: 698000,
      },
      version: 0,
    }))
  })
}

async function mockStorefrontApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    let status = 200
    let body: unknown = {}

    if (path.endsWith('/auth/storefront/')) {
      body = publishedDefaults
    } else if (path.endsWith('/payments/verify/')) {
      status = 400
      body = { message: 'پرداخت توسط درگاه تأیید نشد.' }
    } else if (path.endsWith('/products/floral-girls-dress/similar/')) {
      body = [product]
    } else if (path.endsWith('/products/floral-girls-dress/')) {
      body = product
    } else if (path.endsWith('/products/featured/') || path.endsWith('/products/best_sellers/') || path.endsWith('/products/new_arrivals/')) {
      body = [product]
    } else if (path.endsWith('/products/')) {
      body = { count: 1, next: null, previous: null, results: [product] }
    } else if (path.endsWith('/categories/')) {
      body = [{ id: 2, name: 'دخترانه', slug: 'girls', parent: null }]
    } else if (path.endsWith('/brands/')) {
      body = [{ id: 1, name: 'کوچولو', slug: 'koochoolo' }]
    } else if (path.endsWith('/colors/')) {
      body = [{ id: 1, name: 'صورتی', hex_code: '#e6a0a4' }]
    } else if (path.endsWith('/sizes/')) {
      body = [{ id: 1, name: '۳ تا ۴ سال', order: 10 }]
    } else if (path.endsWith('/reviews/statistics/')) {
      body = { average_rating: 4.8, total_reviews: 24, rating_distribution: {} }
    } else if (path.endsWith('/reviews/my_reviews/')) {
      body = { results: [] }
    } else if (path.endsWith('/reviews/')) {
      body = { results: [] }
    } else if (path.endsWith('/wishlist/')) {
      body = []
    } else if (path.endsWith('/auth/profile/')) {
      body = { id: 7, mobile: '09120000000', full_name: 'مریم احمدی', email: 'maryam@example.com' }
    } else if (path.endsWith('/auth/addresses/')) {
      body = [{ id: 3, title: 'خانه', full_name: 'مریم احمدی', mobile: '09120000000', province: 'تهران', city: 'تهران', address: 'خیابان بهار، پلاک ۱۲', postal_code: '1234567890', is_default: true }]
    } else if (path.endsWith('/shipping-methods/')) {
      body = [{ id: 1, name: 'ارسال استاندارد', description: '۳ تا ۵ روز کاری', base_cost: 65000, free_shipping_threshold: 500000, estimated_days_min: 3, estimated_days_max: 5 }]
    } else if (path.endsWith('/orders/42/')) {
      body = order
    } else if (path.endsWith('/orders/')) {
      body = { results: [order] }
    } else if (path.endsWith('/cart/')) {
      body = { items: [] }
    }

    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

async function expectHealthyPage(page: Page, url: string, allowedConsoleErrors: RegExp[] = []) {
  const pageErrors: string[] = []
  const consoleErrors: string[] = []
  const onPageError = (error: Error) => pageErrors.push(error.message)
  const onConsole = (message: import('@playwright/test').ConsoleMessage) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  }
  page.on('pageerror', onPageError)
  page.on('console', onConsole)

  const response = await page.goto(url, { waitUntil: 'networkidle' })
  expect(response, `No response for ${url}`).not.toBeNull()
  expect(response!.status(), `Unexpected status for ${url}`).toBeLessThan(400)
  await expect(page.locator('body')).toBeVisible()
  const text = (await page.locator('body').innerText()).trim()
  expect(text.length, `Empty body for ${url}`).toBeGreaterThan(0)
  await expect(page.locator('body')).not.toContainText('Application error')
  expect(pageErrors, `Browser errors on ${url}`).toEqual([])
  const unexpectedConsoleErrors = consoleErrors.filter((message) => !allowedConsoleErrors.some((pattern) => pattern.test(message)))
  expect(unexpectedConsoleErrors, `Console errors on ${url}`).toEqual([])

  page.off('pageerror', onPageError)
  page.off('console', onConsole)
}

async function expectNoHorizontalOverflow(page: Page, route: string) {
  await expectHealthyPage(page, `${storefront}${route}`)
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(dimensions.scrollWidth, `Horizontal overflow on ${route}`).toBeLessThanOrEqual(dimensions.clientWidth)
}

test('storefront public and failure routes render without browser errors', async ({ page }) => {
  // This visits eight pages, including cold production SSR, in one test.
  test.setTimeout(60_000)
  await mockStorefrontApi(page)
  for (const route of ['/', '/products', '/products/advanced', '/wishlist', '/cart', '/auth/login', '/products/floral-girls-dress']) {
    await expectHealthyPage(page, `${storefront}${route}`)
  }
  await expectHealthyPage(page, `${storefront}/payment/verify?Authority=bad-authority&Status=OK`, [/status of 400 \(Bad Request\)/])
  await expect(page.getByRole('heading', { name: 'پرداخت انجام نشد' })).toBeVisible()
})

test('authenticated checkout and account routes render with their API contracts', async ({ page }) => {
  test.setTimeout(60_000)
  await seedAuthenticatedShopper(page)
  await mockStorefrontApi(page)
  for (const route of ['/checkout', '/profile', '/orders', '/addresses', '/reviews', '/orders/42']) {
    await expectHealthyPage(page, `${storefront}${route}`)
  }
  await expect(page.getByRole('heading', { name: /سفارش #KC-1403-0042/ })).toBeVisible()
})

for (const viewport of [
  { width: 320, height: 900 },
  { width: 768, height: 1024 },
  { width: 1440, height: 1000 },
  { width: 1920, height: 1080 },
]) {
  test(`storefront layouts do not overflow at ${viewport.width}px`, async ({ page }, testInfo: TestInfo) => {
    // Each viewport visits up to twelve pages and captures two full-page images.
    // Keep individual navigation/assertion deadlines while allowing the whole tour.
    test.setTimeout(120_000)
    await seedAuthenticatedShopper(page)
    await mockStorefrontApi(page)
    await page.setViewportSize(viewport)

    for (const route of ['/', '/products', '/products/advanced', '/products/floral-girls-dress', '/cart', '/checkout', '/profile']) {
      await expectNoHorizontalOverflow(page, route)
    }

    await page.goto(storefront, { waitUntil: 'networkidle' })
    if (viewport.width < 1024) {
      await page.getByRole('button', { name: 'باز کردن منوی موبایل' }).click()
      const drawer = page.getByRole('dialog', { name: 'منوی موبایل' })
      await expect(drawer).toBeVisible()
      await drawer.getByRole('button', { name: 'بستن منوی موبایل' }).click()
      await expect(drawer).toHaveCount(0)

      await page.goto(`${storefront}/products`, { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'فیلتر محصولات' }).click()
      const filters = page.getByRole('dialog', { name: 'فیلتر محصولات' })
      await expect(filters).toBeVisible()
      await filters.getByRole('button', { name: 'بستن فیلتر محصولات' }).click()
      await expect(filters).toHaveCount(0)
    }

    await page.goto(`${storefront}/products/floral-girls-dress`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'نمایش تصویر جزئیات پارچه پیراهن' }).click()
    await expect(page.getByRole('img', { name: 'جزئیات پارچه پیراهن' }).first()).toBeVisible()

    if (viewport.width === 320 || viewport.width === 1440) {
      await page.screenshot({ path: testInfo.outputPath(`product-${viewport.width}.png`), fullPage: true })
      await page.goto(storefront, { waitUntil: 'networkidle' })
      await page.screenshot({ path: testInfo.outputPath(`home-${viewport.width}.png`), fullPage: true })
    }
  })
}

test('admin login page remains healthy', async ({ page }) => {
  await expectHealthyPage(page, `${admin}/login`)
})
