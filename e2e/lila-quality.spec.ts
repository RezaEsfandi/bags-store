import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.LILA_URL || 'http://localhost:3200'

test('catalog renders a bounded first batch and loading more keeps keyboard focus on new products', async ({page,request}) => {
  const api=process.env.E2E_API_URL || 'http://127.0.0.1:8200/api/v1'
  const response=await request.get(api+'/products/?page_size=100')
  expect(response.status()).toBe(200)
  const data=await response.json()
  const products=data.results||data
  expect(products.length).toBeGreaterThan(12)
  await page.goto(base+'/shop')
  const grid=page.locator('.catalog-product-grid')
  await expect(grid.getByTestId('product-card')).toHaveCount(12)
  await page.getByRole('button',{name:'نمایش کیف‌های بیشتر',exact:true}).click()
  await expect(grid.getByTestId('product-card')).toHaveCount(Math.min(24,products.length))
  await expect(grid.locator('.product-image-link').nth(12)).toBeFocused()
  await page.getByRole('textbox',{name:'جستجو در فروشگاه',exact:true}).fill(products[0].name)
  await page.getByRole('button',{name:'جستجوی محصولات',exact:true}).click()
  await expect(grid.getByTestId('product-card')).toHaveCount(1)
  await page.locator('.active-filters .clear-filters').click()
  await expect(grid.getByTestId('product-card')).toHaveCount(12)
})

test('public shopping pages have no serious accessibility violations on desktop and mobile', async ({ page }) => {
  test.setTimeout(180000)
  const failures: unknown[] = []
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['/', '/shop', '/shop/rose', '/cart', '/auth/login', '/contact', '/faq']) {
      await page.goto(base + route)
      await expect(page.locator('main')).toBeVisible()
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      const violations = result.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))
      if (violations.length) failures.push({ width, route, violations: violations.map(v => ({ id:v.id, nodes:v.nodes.map(n => n.target) })) })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${route} overflow`).toBeTruthy()
    }
  }
  expect(failures).toEqual([])
})

test('search dialog has a labelled input and keyboard focus returns to its trigger', async ({ page }) => {
  await page.goto(base)
  const trigger = page.getByRole('button', { name: 'جستجو', exact: true }).first()
  await trigger.click()
  await expect(page.getByRole('textbox', { name: 'جستجوی کیف' })).toBeFocused()
  const result = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([])
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('product HTML exposes safe structured offers and legacy URLs redirect to the canonical page', async ({ page, request }) => {
  const response = await request.get(base + '/products/rose', { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe('/shop/rose')
  await page.goto(base + '/shop/rose')
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() || '{}')
  const product = data['@graph'].find((item: { '@type': string }) => item['@type'] === 'Product')
  expect(product.name).toBeTruthy()
  expect(product.offers.length).toBeGreaterThan(0)
  expect(product.offers.every((offer: {priceCurrency:string;price:number}) => offer.priceCurrency === 'IRR' && offer.price > 0)).toBeTruthy()
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain('/shop/rose')
})

test('failed OTP delivery stays recoverable and never displays a fabricated code', async ({ page }) => {
  await page.route('**/auth/send-otp/', route => route.fulfill({ status: 503, contentType:'application/json', body: JSON.stringify({detail:'سرویس پیامک در دسترس نیست'}) }))
  await page.goto(base + '/auth/login')
  await page.getByLabel('شماره موبایل', { exact: true }).fill('09120000001')
  await page.getByRole('button', { name:'دریافت کد تأیید', exact:true }).click()
  await expect(page.getByRole('button', { name:'دریافت کد تأیید', exact:true })).toBeEnabled()
  await expect(page.getByTestId('development-otp')).toHaveCount(0)
  await expect(page.getByLabel('شماره موبایل', { exact:true })).toBeVisible()
  await expect(page.getByRole('alert').filter({hasText:'سرویس ارسال پیامک در دسترس نیست'}).first()).toBeVisible()
})
