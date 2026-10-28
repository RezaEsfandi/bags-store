import { expect, test } from '@playwright/test'

const base = process.env.E2E_STOREFRONT_URL || 'http://127.0.0.1:3000'
test.setTimeout(15000)

test('console development login explains the returned test code', async ({ page }) => {
  await page.route('**/api/v1/auth/send-otp/', route => route.fulfill({ json: { development_code: '123456', expires_in: 120 } }))
  await page.goto(`${base}/auth/login`)
  await page.getByLabel('شماره موبایل', { exact: true }).fill('09123456789')
  await page.getByRole('button', { name: 'دریافت کد تأیید' }).click()
  await expect(page.getByTestId('development-otp')).toContainText('123456')
})

test('demo gateway approves payment through the API and shows verification result', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('access_token', 'test-token')
    localStorage.setItem('auth-storage', JSON.stringify({ state: { user: { id: 1 }, isAuthenticated: true }, version: 0 }))
  })
  let approved = false
  await page.route('**/api/v1/payments/demo/**', async route => {
    if (route.request().method() === 'POST') {
      approved = route.request().postDataJSON().outcome === 'approved'
      await route.fulfill({ json: { callback_url: `${base}/payment/verify?Authority=demo-test&Status=OK` } })
    } else await route.fulfill({ json: { amount: 250000, order_id: 1, status: 'pending' } })
  })
  await page.route('**/api/v1/payments/verify/', route => route.fulfill({ json: { success: true, ref_id: 'DEMO-1', amount: 250000, order_id: 1 } }))
  await page.goto(`${base}/payment/demo?authority=demo-test`)
  await page.getByRole('button', { name: 'شبیه‌سازی پرداخت موفق' }).click()
  await expect(page.getByRole('heading', { name: 'سفارش شما با موفقیت ثبت شد!' })).toBeVisible()
  expect(approved).toBe(true)
})

test('sale navigation requests actual discounted products', async ({ page }) => {
  let saleRequested = false
  await page.route('**/api/v1/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/auth/storefront/')) return route.fulfill({ json: {
      version: 1, navigation_auto_categories: false,
      navigation: [{ label: 'فروش ویژه', href: '/products?onSale=true', enabled: true, accent: true }],
    } })
    if (url.pathname.endsWith('/products/') && url.searchParams.get('on_sale') === 'true') saleRequested = true
    await route.fulfill({ json: { count: 0, results: [] } })
  })
  await page.goto(base)
  await page.getByRole('link', { name: 'فروش ویژه', exact: true }).first().click()
  await expect(page).toHaveURL(/onSale=true/)
  await expect.poll(() => saleRequested).toBe(true)
})

test('search engine routes expose public content and exclude private flows', async ({ request }) => {
  const robots = await request.get(`${base}/robots.txt`)
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Disallow: /checkout')
  const sitemap = await request.get(`${base}/sitemap.xml`)
  expect(sitemap.status()).toBe(200)
  const xml = await sitemap.text()
  expect(xml).toContain('/products')
  expect(xml).not.toContain('/checkout')
  expect(xml).not.toContain('/profile')
})
