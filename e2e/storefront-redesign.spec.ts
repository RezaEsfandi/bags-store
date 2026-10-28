import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Preserve coverage of the original clothing theme through its explicit preset.
const publishedDefaults = JSON.parse(readFileSync('store-presets/kids.json', 'utf8')).content

const storefront = (process.env.E2E_STOREFRONT_URL || 'http://localhost:3000').replace(/\/$/, '')

const sampleProducts = [
  {
    id: 101,
    name: 'پیراهن گلدار دخترانه',
    slug: 'floral-girls-dress',
    short_description: 'پیراهن لطیف برای روزهای آفتابی',
    category: { id: 2, name: 'دخترانه', slug: 'girls', parent: null },
    brand: { id: 1, name: 'کوچولو', slug: 'koochoolo' },
    primary_image: { id: 11, image: '/placeholder-product.svg', alt_text: 'پیراهن گلدار', is_primary: true },
    images: [{ id: 11, image: '/placeholder-product.svg', alt_text: 'پیراهن گلدار', is_primary: true }],
    min_price: 698000,
    max_price: 698000,
    price: 698000,
    default_variant_id: 1001,
    stock: 8,
    total_stock: 8,
    variants_count: 2,
    sales_count: 42,
    views_count: 310,
    is_featured: true,
    is_active: true,
    created_at: '2026-09-20T10:00:00Z',
    rating: 4.8,
    reviews_count: 24,
    colors: [{ name: 'کرم', hex_code: '#f4eadf' }, { name: 'هلویی', hex_code: '#e8a184' }],
  },
  {
    id: 102,
    name: 'ژاکت بافت کودک',
    slug: 'kids-knit-cardigan',
    short_description: 'بافت گرم و سبک',
    category: { id: 3, name: 'پسرانه', slug: 'boys', parent: null },
    brand: { id: 2, name: 'بامبینو', slug: 'bambino' },
    primary_image: null,
    images: [],
    min_price: 589000,
    max_price: 589000,
    price: 589000,
    default_variant_id: null,
    stock: 0,
    total_stock: 0,
    variants_count: 0,
    sales_count: 18,
    views_count: 128,
    is_featured: true,
    is_active: true,
    created_at: '2026-09-18T10:00:00Z',
  },
]

const sampleProductDetail = {
  ...sampleProducts[0],
  description: 'پیراهنی سبک با پارچه پنبه‌ای و دوخت نرم برای بازی و مهمانی.',
  age_group: '۳ تا ۶ سال',
  gender: 'girls',
  images: [
    { id: 11, image: '/placeholder-product.svg', alt_text: 'نمای روبه‌روی پیراهن', is_primary: true },
    { id: 12, image: '/images/storefront/category-girls.png', alt_text: 'جزئیات پارچه پیراهن', is_primary: false },
  ],
  variants: [
    {
      id: 201,
      sku: 'DRESS-PINK-34',
      size: { id: 1, name: '۳ تا ۴ سال', order: 10 },
      color: { id: 1, name: 'صورتی', hex_code: '#e6a0a4' },
      price: 698000,
      stock: 4,
      available_stock: 4,
      is_in_stock: true,
      is_active: true,
    },
    {
      id: 202,
      sku: 'DRESS-CREAM-56',
      size: { id: 2, name: '۵ تا ۶ سال', order: 20 },
      color: { id: 2, name: 'کرم', hex_code: '#eadac7' },
      price: 728000,
      stock: 2,
      available_stock: 2,
      is_in_stock: true,
      is_active: true,
    },
  ],
  available_sizes: [{ id: 1, name: '۳ تا ۴ سال' }, { id: 2, name: '۵ تا ۶ سال' }],
  available_colors: [{ id: 1, name: 'صورتی', hex_code: '#e6a0a4' }, { id: 2, name: 'کرم', hex_code: '#eadac7' }],
}

async function seedAuthenticatedUser(page: Page) {
  await page.addInitScript(() => {
    const user = { id: 7, mobile: '09120000000', full_name: 'مادر آوا', email: 'ava@example.com' }
    localStorage.setItem('access_token', 'e2e-access-token')
    localStorage.setItem('auth_user', JSON.stringify(user))
    localStorage.setItem('auth-storage', JSON.stringify({ state: { user, isAuthenticated: true }, version: 0 }))
  })
}

async function seedCart(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('cart-storage', JSON.stringify({
      state: {
        items: [{
          id: 51,
          variantId: 201,
          slug: 'floral-girls-dress',
          productName: 'پیراهن گلدار دخترانه',
          name: 'پیراهن گلدار دخترانه',
          price: 695000,
          quantity: 2,
          image: '/placeholder-product.svg',
          size: '۳ تا ۴ سال',
          color: 'صورتی',
          variant: { size: '۳ تا ۴ سال', color: 'صورتی' },
        }],
        totalItems: 2,
        totalPrice: 1390000,
      },
      version: 0,
    }))
  })
}

async function seedGuestCart(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('cart-storage', JSON.stringify({
      state: {
        items: [{
          id: 201,
          variantId: 201,
          slug: 'floral-girls-dress',
          productName: 'پیراهن گلدار دخترانه',
          name: 'پیراهن گلدار دخترانه',
          price: 698000,
          quantity: 1,
          image: '/placeholder-product.svg',
          size: '۳ تا ۴ سال',
          color: 'صورتی',
        }],
        totalItems: 1,
        totalPrice: 698000,
      },
      version: 0,
    }))
  })
}

async function mockProductDetail(page: Page, detail = sampleProductDetail) {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    let body: unknown

    if (path.endsWith('/products/floral-girls-dress/similar/')) {
      body = sampleProducts
    } else if (path.endsWith('/products/floral-girls-dress/')) {
      body = detail
    } else if (path.endsWith('/reviews/statistics/')) {
      body = { average_rating: 4.8, total_reviews: 24, rating_distribution: {} }
    } else if (path.endsWith('/reviews/')) {
      body = { results: [{ id: 1, rating: 5, title: 'لطیف و خوش‌دوخت', comment: 'برای مهمانی خیلی خوب بود.', user: { full_name: 'مادر آوا' }, is_approved: true }] }
    } else if (path.endsWith('/wishlist/')) {
      body = []
    } else if (path.endsWith('/cart/') && request.method() === 'POST') {
      body = { id: 7, items: [{ id: 91, variant: detail.variants[0], quantity: request.postDataJSON().quantity }], total_items: request.postDataJSON().quantity, total_price: detail.variants[0].price }
    } else {
      await route.continue()
      return
    }

    await route.fulfill({ status: request.method() === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

async function mockCatalog(page: Page, products = sampleProducts) {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    let body: unknown
    let status = 200

    if (path.endsWith('/auth/storefront/')) {
      body = publishedDefaults
    } else if (path.endsWith('/cart/') && request.method() === 'POST') {
      const variantId = request.postDataJSON().variant_id
      body = { id: 8, items: [{ id: 92, variant: { id: variantId }, quantity: 1 }], total_items: 1, total_price: 698000 }
      status = 201
    } else if (path.endsWith('/categories/')) {
      body = [
        { id: 1, name: 'نوزادی', slug: 'baby', parent: null },
        { id: 2, name: 'دخترانه', slug: 'girls', parent: null },
        { id: 3, name: 'پسرانه', slug: 'boys', parent: null },
      ]
    } else if (path.endsWith('/brands/')) {
      body = [{ id: 1, name: 'کوچولو', slug: 'koochoolo' }]
    } else if (path.endsWith('/colors/')) {
      body = [{ id: 1, name: 'هلویی', hex_code: '#e8a184' }, { id: 2, name: 'مریم‌گلی', hex_code: '#8d9c7a' }]
    } else if (path.endsWith('/sizes/')) {
      body = [{ id: 1, name: '۳ تا ۴ سال', order: 10 }, { id: 2, name: '۵ تا ۶ سال', order: 20 }]
    } else if (path.endsWith('/reviews/')) {
      body = { results: [{ id: 1, rating: 5, title: 'انتخابی لطیف', comment: 'کیفیت پارچه عالی بود.', user: { full_name: 'مادر آوا' }, is_approved: true }] }
    } else if (path.endsWith('/products/floral-girls-dress/')) {
      body = sampleProductDetail
    } else if (path.endsWith('/products/floral-girls-dress/similar/')) {
      body = products
    } else if (path.includes('/products/')) {
      body = path.endsWith('/best_sellers/') || path.endsWith('/new_arrivals/') || path.endsWith('/featured/')
        ? products
        : { count: products.length, next: null, previous: null, results: products }
    } else {
      await route.continue()
      return
    }

    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  })
}

test('storefront brand system replaces the generic theme without mobile overflow', async ({ page }) => {
  await mockCatalog(page)
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(storefront, { waitUntil: 'domcontentloaded' })

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('link', { name: /دنیای کوچولو/ }).first()).toBeVisible()
  await expect(page.getByText('Kids Fashion', { exact: true })).toHaveCount(0)

  const primary = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--store-primary').trim(),
  )
  expect(primary.toLowerCase()).toBe('#9a623e')

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(hasHorizontalOverflow).toBe(false)
})

test('store shell hydrates the real cart count and exposes service navigation', async ({ page }) => {
  await mockCatalog(page)
  await page.addInitScript(() => {
    localStorage.setItem('cart-storage', JSON.stringify({
      state: {
        items: [
          { id: 51, variantId: 51, productName: 'پیراهن گلدار', name: 'پیراهن گلدار', price: 690000, quantity: 2, image: '' },
          { id: 72, variantId: 72, productName: 'ژاکت بافت', name: 'ژاکت بافت', price: 590000, quantity: 1, image: '' },
        ],
        totalItems: 3,
        totalPrice: 1970000,
      },
      version: 0,
    }))
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(storefront, { waitUntil: 'domcontentloaded' })

  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'پیگیری سفارش' })).toHaveAttribute('href', '/orders')
  await expect(header.getByRole('link', { name: 'راهنمای خرید' })).toHaveAttribute('href', '/faq')
  await expect(page.getByRole('navigation', { name: 'دسته‌بندی محصولات' })).toContainText('نوزادی')
  await expect(page.getByRole('navigation', { name: 'دسته‌بندی محصولات' })).toContainText('فروش ویژه')
  await expect(page.getByRole('link', { name: /سبد خرید، ۳ کالا/ })).toBeVisible()
})

test('mobile drawer closes after navigation and newsletter exposes its real success state', async ({ page }) => {
  await mockCatalog(page)
  await page.route('**/*', async (route) => {
    if (route.request().url().includes('/auth/newsletter/')) {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Subscribed successfully', email: 'parent@example.com' }),
      })
      return
    }
    await route.fallback()
  })
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(storefront, { waitUntil: 'domcontentloaded' })

  await page.getByRole('button', { name: 'باز کردن منوی موبایل' }).click()
  await expect(page.getByRole('dialog', { name: 'منوی موبایل' })).toBeVisible()
  await page.getByRole('dialog', { name: 'منوی موبایل' }).getByRole('link', { name: 'دخترانه' }).click()
  await expect(page.getByRole('dialog', { name: 'منوی موبایل' })).toHaveCount(0)

  await page.goto(storefront, { waitUntil: 'domcontentloaded' })
  await page.getByLabel('ایمیل خبرنامه').fill('parent@example.com')
  const newsletterResponse = page.waitForResponse((response) => response.url().includes('/auth/newsletter/'), { timeout: 5000 })
  const subscribeButton = page.getByRole('button', { name: 'عضویت در خبرنامه' })
  await expect(subscribeButton).toBeEnabled()
  await subscribeButton.click()
  expect((await newsletterResponse).status()).toBe(201)
  await expect(page.getByText('عضویت شما با موفقیت انجام شد')).toBeVisible()
})

test('home composes the boutique story in the required order from API products', async ({ page }) => {
  await mockCatalog(page)
  await page.setViewportSize({ width: 1440, height: 1200 })
  await page.goto(storefront, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'لباس‌های کوچک، داستان‌های بزرگ' })).toBeVisible()
  const sectionNames = ['دسته‌های دوست‌داشتنی', 'پرفروش‌ترین‌ها', 'کالکشن فصل', 'چرا دنیای کوچولو؟', 'داستان دنیای کوچولو', 'حرف‌های گرم خانواده‌ها']
  const positions: number[] = []
  for (const name of sectionNames) {
    const heading = page.getByRole('heading', { name })
    await expect(heading).toBeVisible()
    positions.push((await heading.boundingBox())!.y)
  }
  expect(positions).toEqual([...positions].sort((a, b) => a - b))
  await expect(page.getByRole('link', { name: /پیراهن گلدار دخترانه/ }).first()).toBeVisible()
  await expect(page.getByText('۶۹۸٬۰۰۰ تومان').first()).toBeVisible()
  await expect(page.locator('img[src*="placeholder-product"]').first()).toBeVisible()
})

test('product discovery keeps URL filters and provides a usable mobile drawer', async ({ page }) => {
  await mockCatalog(page)
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(`${storefront}/products`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'دنیای لباس‌های کوچولو' })).toBeVisible()
  await page.getByRole('button', { name: 'فیلتر محصولات' }).click()
  const filters = page.getByRole('dialog', { name: 'فیلتر محصولات' })
  await expect(filters).toBeVisible()
  await filters.getByRole('checkbox', { name: 'دخترانه' }).check()
  await filters.getByRole('button', { name: 'اعمال فیلترها' }).click()
  await expect(page).toHaveURL(/categories=girls/)
  await expect(page.getByRole('link', { name: /پیراهن گلدار دخترانه/ })).toBeVisible()
  await expect(page.getByRole('article').filter({ hasText: 'ژاکت بافت کودک' }).getByText('هنوز امتیازی ندارد')).toBeVisible()
})

test('desktop filters keep long category lists and their apply control reachable', async ({ page }) => {
  await mockCatalog(page)
  await page.route('**/api/v1/categories/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(Array.from({ length: 40 }, (_, index) => ({ id: index + 1, name: `دسته ${index + 1}`, slug: `category-${index + 1}` }))) }))
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(`${storefront}/products`)
  await page.locator('aside:visible').scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'اعمال فیلترها' })).toBeInViewport()
  await page.getByLabel('دسته 40', { exact: true }).check({ timeout: 4000 })
  await page.getByRole('button', { name: 'اعمال فیلترها' }).click({ timeout: 4000 })
  await expect(page).toHaveURL(/categories=category-40/)
})

test('advanced product discovery uses the boutique shell and keeps quick view usable', async ({ page }) => {
  await mockCatalog(page)
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(`${storefront}/products/advanced`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'انتخاب پیشرفته کوچولوها' })).toBeVisible()
  await page.getByRole('button', { name: 'فیلتر محصولات' }).click()
  await expect(page.getByRole('dialog', { name: 'فیلتر محصولات' })).toBeVisible()
  await page.getByRole('button', { name: 'بستن فیلتر محصولات' }).last().click()
  await page.getByRole('button', { name: 'پیش‌نمایش پیراهن گلدار دخترانه' }).click()
  await expect(page.getByRole('dialog', { name: 'پیش‌نمایش پیراهن گلدار دخترانه' })).toBeVisible()
  const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth)
})

test('product cards persist the cart item id from the real cart response', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await mockCatalog(page)
  await page.goto(`${storefront}/products`, { waitUntil: 'domcontentloaded' })

  await page.getByRole('button', { name: 'افزودن پیراهن گلدار دخترانه به سبد خرید' }).click()
  await expect(page.getByText('محصول به سبد خرید اضافه شد')).toBeVisible()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items?.[0]?.id)).toBe(92)
})

test('product discovery renders a truthful empty state', async ({ page }) => {
  await mockCatalog(page, [])
  await page.goto(`${storefront}/products`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'محصولی با این فیلترها پیدا نشد' })).toBeVisible()
})

test('product detail posts only the exact selected variant and exposes the editorial gallery', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await mockProductDetail(page)
  await page.setViewportSize({ width: 1440, height: 1100 })
  await page.goto(`${storefront}/products/floral-girls-dress`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'پیراهن گلدار دخترانه', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'نمایش تصویر جزئیات پارچه پیراهن' }).click()
  await expect(page.getByRole('img', { name: 'جزئیات پارچه پیراهن' }).first()).toBeVisible()

  const addToCart = page.getByRole('button', { name: 'افزودن به سبد خرید' })
  await page.getByRole('button', { name: 'سایز ۳ تا ۴ سال' }).click()
  await page.getByRole('button', { name: 'رنگ کرم' }).click()
  await expect(page.getByText('این ترکیب موجود نیست')).toBeVisible()
  await expect(addToCart).toBeDisabled()

  await page.getByRole('button', { name: 'رنگ صورتی' }).click()
  await expect(addToCart).toBeEnabled()
  const cartRequest = page.waitForRequest((request) => request.url().endsWith('/cart/') && request.method() === 'POST')
  await addToCart.click()
  expect((await cartRequest).postDataJSON()).toEqual({ variant_id: 201, quantity: 1 })
  await expect(page.getByText('محصول به سبد خرید اضافه شد')).toBeVisible()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items?.[0]?.id)).toBe(91)

  await expect(page.getByRole('heading', { name: 'توضیحات محصول' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'محصولات مرتبط' })).toBeVisible()
})

test('product detail never fabricates a cart id when variants are missing', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await mockProductDetail(page, { ...sampleProductDetail, variants: [], available_sizes: [], available_colors: [] })
  await page.goto(`${storefront}/products/floral-girls-dress`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByText('این محصول هنوز گزینهٔ فروش فعالی ندارد.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'افزودن به سبد خرید' })).toBeDisabled()
})

test('wishlist requires authentication and links to the real login flow', async ({ page }) => {
  await page.goto(`${storefront}/wishlist`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'علاقه‌مندی‌های شما' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'ورود به حساب' })).toHaveAttribute('href', '/auth/login?redirect=/wishlist')
})

test('wishlist renders an authenticated empty state', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await page.route('**/api/v1/wishlist/', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }))
  await page.goto(`${storefront}/wishlist`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { name: 'هنوز چیزی اینجا نیست' })).toBeVisible()
})

test('wishlist removal uses the persisted API item id', async ({ page }) => {
  await seedAuthenticatedUser(page)
  let removed = false
  await page.route('**/api/v1/wishlist/**', async (route) => {
    const request = route.request()
    if (request.method() === 'DELETE') {
      removed = true
      await route.fulfill({ status: 204, body: '' })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(removed ? [] : [{ id: 701, product: sampleProducts[0] }]),
    })
  })
  await page.goto(`${storefront}/wishlist`, { waitUntil: 'domcontentloaded' })

  const deleteRequest = page.waitForRequest((request) => request.url().endsWith('/wishlist/701/') && request.method() === 'DELETE')
  await page.getByRole('button', { name: 'حذف پیراهن گلدار دخترانه از علاقه‌مندی‌ها' }).click()
  await deleteRequest
  await expect(page.getByRole('heading', { name: 'هنوز چیزی اینجا نیست' })).toBeVisible()
})

test('cart keeps the persisted cart item id for quantity and removal calls', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await seedCart(page)
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path.endsWith('/cart/update_item/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item_id: 51, quantity: 3 }) })
    } else if (path.endsWith('/cart/remove_item/')) {
      await route.fulfill({ status: 204, body: '' })
    } else if (path.endsWith('/products/best_sellers/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(sampleProducts) })
    } else {
      await route.continue()
    }
  })
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(`${storefront}/cart`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'سبد خرید شما' })).toBeVisible()
  const row = page.getByTestId('cart-item-51')
  const updateRequest = page.waitForRequest((request) => request.url().endsWith('/cart/update_item/') && request.method() === 'PATCH')
  await row.getByRole('button', { name: 'افزایش تعداد' }).click()
  expect((await updateRequest).postDataJSON()).toEqual({ item_id: 51, quantity: 3 })

  const removeRequest = page.waitForRequest((request) => request.url().includes('/cart/remove_item/') && request.method() === 'DELETE')
  await row.getByRole('button', { name: 'حذف پیراهن گلدار دخترانه از سبد خرید' }).click()
  expect(new URL((await removeRequest).url()).searchParams.get('item_id')).toBe('51')
  await expect(page.getByRole('heading', { name: 'سبد خریدتان خالی است' })).toBeVisible()
})

test('cart recovers deleted server item ids after returning from failed payment', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await seedCart(page)
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/cart/update_item/') || path.endsWith('/cart/remove_item/')) {
      await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Item not found' }) })
    } else if (path.endsWith('/cart/') && route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({ variant_id: 201, quantity: 3 })
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 7, items: [{ id: 95, variant: { id: 201 }, quantity: 3 }] }) })
    } else if (path.endsWith('/payments/verify/')) {
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'پرداخت ناموفق بود' }) })
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    }
  })
  await page.goto(`${storefront}/payment/verify?Authority=failed&Status=OK`)
  await page.getByRole('link', { name: 'بازگشت به سبد خرید' }).click()
  await page.getByTestId('cart-item-51').getByRole('button', { name: 'افزایش تعداد' }).click()
  const restored = page.getByTestId('cart-item-95')
  await expect(restored).toBeVisible()
  await restored.getByRole('button', { name: 'حذف پیراهن گلدار دخترانه از سبد خرید' }).click()
  await expect(page.getByRole('heading', { name: 'سبد خریدتان خالی است' })).toBeVisible()
})

test('checkout preserves order contracts, free shipping, coupon total and payment callback', async ({ page }) => {
  await seedAuthenticatedUser(page)
  await seedCart(page)
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    let body: unknown
    let status = 200

    if (path.endsWith('/auth/addresses/') && request.method() === 'GET') {
      body = [{ id: 81, title: 'خانه', full_name: 'مادر آوا', mobile: '09120000000', province: 'تهران', city: 'تهران', address: 'خیابان بهار، پلاک ۱۲', postal_code: '1234567890', is_default: true }]
    } else if (path.endsWith('/shipping-methods/')) {
      body = [{ id: 9, name: 'ارسال استاندارد', description: 'تحویل مطمئن', base_cost: 65000, free_shipping_threshold: 1000000, estimated_days_min: 3, estimated_days_max: 5 }]
    } else if (path.endsWith('/coupons/validate/')) {
      body = { code: 'KID20', description: 'هدیه خانواده کوچولو', discount: 200000 }
    } else if (path.endsWith('/cart/clear/') && request.method() === 'DELETE') {
      body = {}
      status = 204
    } else if (path.endsWith('/cart/') && request.method() === 'POST') {
      body = { id: 51, quantity: request.postDataJSON().quantity }
      status = 201
    } else if (path.endsWith('/orders/create_order/')) {
      body = { id: 501, order_number: 'KC-501' }
      status = 201
    } else if (path.endsWith('/payments/initiate/')) {
      body = { payment_url: '', authority: 'AUTH-501' }
      status = 201
    } else {
      await route.continue()
      return
    }

    await route.fulfill({ status, contentType: 'application/json', body: status === 204 ? '' : JSON.stringify(body) })
  })
  await page.goto(`${storefront}/checkout`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'تکمیل سفارش' })).toBeVisible()
  await expect(page.getByLabel('مراحل تکمیل سفارش')).toContainText('اطلاعات ارسال')
  await expect(page.getByTestId('shipping-cost')).toHaveText('رایگان')

  await page.getByLabel('کد تخفیف').fill('KID20')
  const couponRequest = page.waitForRequest((request) => request.url().endsWith('/coupons/validate/') && request.method() === 'POST')
  await page.getByRole('button', { name: 'اعمال کد' }).click()
  expect((await couponRequest).postDataJSON()).toEqual({ code: 'KID20', subtotal: 1390000 })
  await expect(page.getByText('- ۲۰۰٬۰۰۰ تومان')).toHaveCount(1)
  await expect(page.getByTestId('payable-total')).toHaveText('۱٬۱۹۰٬۰۰۰ تومان')

  const orderRequest = page.waitForRequest((request) => request.url().endsWith('/orders/create_order/') && request.method() === 'POST')
  const paymentRequest = page.waitForRequest((request) => request.url().endsWith('/payments/initiate/') && request.method() === 'POST')
  await page.getByRole('button', { name: 'پرداخت و ثبت سفارش' }).click()
  expect((await orderRequest).postDataJSON()).toEqual({ address_id: 81, notes: '', coupon_code: 'KID20', shipping_method_id: 9 })
  expect((await paymentRequest).postDataJSON()).toEqual({ order_id: 501, callback_url: `${storefront}/payment/verify` })
})

test('successful payment verification renders only real response fields and clears the cart once', async ({ page }) => {
  await seedCart(page)
  let verifyCalls = 0
  await page.route('**/api/v1/payments/verify/', async (route) => {
    verifyCalls += 1
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ref_id: '987654321', amount: 1390000, order_id: 501 }) })
  })
  await page.goto(`${storefront}/payment/verify?Authority=AUTH-501&Status=OK`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'سفارش شما با موفقیت ثبت شد!' })).toBeVisible()
  await expect(page.getByText('987654321')).toBeVisible()
  await expect(page.getByText('۱٬۳۹۰٬۰۰۰ تومان')).toBeVisible()
  await expect(page.getByRole('link', { name: 'مشاهده جزئیات سفارش' })).toHaveAttribute('href', '/orders/501')
  expect(verifyCalls).toBe(1)
  const storedItems = await page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items)
  expect(storedItems).toEqual([])
})

test('failed payment verification keeps the cart and explains the real failure', async ({ page }) => {
  await seedCart(page)
  await page.route('**/api/v1/payments/verify/', (route) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'پرداخت از سوی بانک تأیید نشد' }) }))
  await page.goto(`${storefront}/payment/verify?Authority=AUTH-FAIL&Status=OK`, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: 'پرداخت انجام نشد' })).toBeVisible()
  await expect(page.getByText('پرداخت از سوی بانک تأیید نشد')).toBeVisible()
  await expect(page.getByRole('link', { name: 'بازگشت به سبد خرید' })).toHaveAttribute('href', '/cart')
  const storedItems = await page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items)
  expect(storedItems).toHaveLength(1)
})

test('account routes are guarded and the login form exposes labelled real controls', async ({ page }) => {
  await page.goto(`${storefront}/orders`, { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(`${storefront}/auth/login?redirect=/orders`)
  await expect(page.getByRole('heading', { name: 'ورود به دنیای کوچولو' })).toBeVisible()
  await expect(page.getByLabel('شماره موبایل')).toBeVisible()
  await expect(page.getByRole('button', { name: 'دریافت کد تأیید' })).toBeEnabled()
})

test('login merges a guest cart and keeps backend cart item ids before redirecting', async ({ page }) => {
  await seedGuestCart(page)
  let clearRequests = 0
  const savedItem = { id: 92, variant: { id: 202, sku: 'SAVED-202', price: 250000, size: { name: '۳ سال' }, color: { name: 'کرم' } }, quantity: 2 }
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path.endsWith('/auth/send-otp/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'sent' }) })
    } else if (path.endsWith('/auth/verify-otp/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: 'access-token', refresh: 'refresh-token', user: { id: 7, mobile: '09120000000', full_name: 'مادر آوا', email: 'ava@example.com' } }) })
    } else if (path.endsWith('/cart/clear/')) {
      clearRequests += 1
      await route.fulfill({ status: 204, body: '' })
    } else if (path.endsWith('/cart/') && request.method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 7, items: [{ id: 91, variant: { id: 201, price: 698000 }, quantity: 1 }, savedItem], total_items: 3, total_price: 1198000 }) })
    } else if (path.endsWith('/cart/') && request.method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 7, items: [savedItem], total_items: 2, total_price: 500000 }) })
    } else if (path.endsWith('/products/best_sellers/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    }
  })
  await page.goto(`${storefront}/auth/login?redirect=/cart`, { waitUntil: 'domcontentloaded' })

  await page.getByLabel('شماره موبایل').fill('09120000000')
  await page.getByRole('button', { name: 'دریافت کد تأیید' }).click()
  for (let index = 0; index < 6; index += 1) await page.getByLabel(`رقم ${index + 1} کد تأیید`).fill(String(index + 1))
  await page.getByRole('button', { name: 'تأیید و ورود' }).click()

  await expect(page).toHaveURL(`${storefront}/cart`)
  await expect(page.getByTestId('cart-item-91')).toBeVisible()
  await expect(page.getByTestId('cart-item-92')).toBeVisible()
  expect(clearRequests).toBe(0)
  const storedItem = await page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items?.[0])
  expect(storedItem).toMatchObject({ id: 91, variantId: 201, quantity: 1 })
})

test('private account routes distinguish API failures from empty data', async ({ page }) => {
  await seedAuthenticatedUser(page)
  let failingSuffix = ''
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith(failingSuffix)) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'service unavailable' }) })
      return
    }
    if (path.endsWith('/auth/profile/')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 7, mobile: '09120000000', full_name: 'مادر آوا', email: 'ava@example.com' }) })
      return
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) })
  })

  for (const scenario of [
    { route: '/profile', api: '/auth/profile/', heading: 'دریافت اطلاعات حساب انجام نشد' },
    { route: '/addresses', api: '/auth/addresses/', heading: 'دریافت آدرس‌ها انجام نشد' },
    { route: '/reviews', api: '/reviews/my_reviews/', heading: 'دریافت نظرها انجام نشد' },
    { route: '/orders/42', api: '/orders/42/', heading: 'دریافت جزئیات سفارش انجام نشد' },
    { route: '/reviews/new?order=42', api: '/orders/42/', heading: 'دریافت سفارش انجام نشد' },
  ]) {
    failingSuffix = scenario.api
    await page.goto(`${storefront}${scenario.route}`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: scenario.heading })).toBeVisible()
  }
})

test('server-rendered controls wait for their event handlers before accepting input', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } })
  try {
    const page = await context.newPage()
    await page.goto(`${storefront}/contact`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('button', { name: 'باز کردن منوی موبایل' })).toBeDisabled()
    await expect(page.getByLabel('نام و نام خانوادگی')).toBeDisabled()
    await expect(page.getByLabel('پیام', { exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'ارسال پیام' })).toBeDisabled()
  } finally {
    await context.close()
  }
})

test('contact form submits its labelled fields to the existing endpoint', async ({ page }) => {
  await mockCatalog(page)
  await page.route('**/api/v1/auth/contact/', (route) => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ message: 'received' }) }))
  await page.goto(`${storefront}/contact`, { waitUntil: 'domcontentloaded' })

  await page.getByLabel('نام و نام خانوادگی').fill('مریم احمدی')
  await page.getByLabel('ایمیل', { exact: true }).fill('maryam@example.com')
  await page.getByLabel('شماره موبایل').fill('09120000000')
  await page.getByLabel('موضوع').fill('راهنمای انتخاب سایز')
  await page.getByLabel('پیام').fill('برای انتخاب سایز مناسب راهنمایی می‌خواهم.')
  const contactRequest = page.waitForRequest((request) => request.url().endsWith('/auth/contact/') && request.method() === 'POST')
  await page.getByRole('button', { name: 'ارسال پیام' }).click()
  expect((await contactRequest).postDataJSON()).toEqual({ name: 'مریم احمدی', email: 'maryam@example.com', mobile: '09120000000', subject: 'راهنمای انتخاب سایز', message: 'برای انتخاب سایز مناسب راهنمایی می‌خواهم.' })
  await expect(page.getByText('پیام شما با موفقیت ارسال شد')).toBeVisible()
})
