import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const admin = process.env.E2E_ADMIN_URL || 'http://127.0.0.1:3002'
const store = process.env.E2E_STOREFRONT_URL || 'http://127.0.0.1:3000'
const api = process.env.E2E_API_URL || 'http://127.0.0.1:8000/api/v1'
test.skip(process.env.E2E_DEMO_INTEGRATION !== '1', 'Requires local demo API and generated staff credentials.')
test.setTimeout(90000)

test('staff publishes brand, banner, menu, image and page content to the real storefront', async ({ page, request, context }) => {
  expect((await (await request.get(`${api}/auth/store-config/`)).json()).demo_mode).toBe(true)
  const access = JSON.parse(readFileSync('.local/demo-access.json', 'utf8'))
  const login = await request.post(`${api}/auth/admin/login/`, { data: { email: access.email, password: access.password } })
  expect(login.ok()).toBe(true)
  const auth = await login.json()
  const headers = { Authorization: `Bearer ${auth.access_token}` }
  const original = await (await request.get(`${api}/auth/admin/storefront/`, { headers })).json()
  await page.addInitScript(auth => {
    localStorage.setItem('admin_token', auth.access_token)
    localStorage.setItem('admin_user', JSON.stringify(auth.user))
  }, auth)
  try {
    await page.goto(`${admin}/site-content`)
    await page.getByLabel('نام فروشگاه', { exact: true }).fill('فروشگاه آزمون انتشار')
    await page.getByLabel('عنوان بنر اصلی', { exact: true }).fill('بنر واقعی ثبت‌شده توسط مدیر')
    await page.getByLabel('عنوان صفحه درباره ما', { exact: true }).fill('درباره فروشگاه آزمون')
    const firstLink = page.getByRole('region', { name: 'پیوندهای منوی اصلی 1', exact: true })
    await firstLink.getByRole('textbox').nth(0).fill('منوی آزمون مدیر')
    await firstLink.getByRole('textbox').nth(1).fill('/products?search=demo')
    await page.getByLabel('عنوان پیش‌فرض سایت در جستجو', { exact: true }).fill('عنوان سئوی آزمون انتشار')
    await page.getByLabel('بارگذاری نشان فروشگاه', { exact: true }).setInputFiles('frontend/public/images/storefront/category-girls.png')
    await expect(page.getByLabel('نشان فروشگاه', { exact: true })).toHaveValue(/\/media\/storefront\//)
    await page.getByRole('button', { name: 'ذخیره محتوای سایت', exact: true }).click()
    await expect(page.getByRole('status')).toContainText('ذخیره و منتشر شد')
    const publicPage = await context.newPage()
    await publicPage.goto(store)
    await expect(publicPage.getByRole('heading', { name: 'بنر واقعی ثبت‌شده توسط مدیر', exact: true })).toBeVisible()
    await expect(publicPage.getByRole('link', { name: 'منوی آزمون مدیر', exact: true }).first()).toHaveAttribute('href', '/products?search=demo')
    await expect(publicPage).toHaveTitle('عنوان سئوی آزمون انتشار')
    await expect.poll(() => publicPage.locator('header img').evaluateAll(images => images.some(img => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0))).toBe(true)
    await publicPage.goto(`${store}/about`)
    await expect(publicPage.getByRole('heading', { name: 'درباره فروشگاه آزمون', exact: true })).toBeVisible()
    await expect(publicPage).toHaveTitle(/درباره فروشگاه آزمون.*فروشگاه آزمون انتشار/)
    await publicPage.close()
    await page.reload()
    await expect(page.getByLabel('عنوان بنر اصلی', { exact: true })).toHaveValue('بنر واقعی ثبت‌شده توسط مدیر')
    const disabledPage = { ...original, pages: { ...original.pages, shipping: { ...original.pages.shipping, enabled: false } } }
    expect((await request.put(`${api}/auth/admin/storefront/`, { headers, data: disabledPage })).ok()).toBe(true)
    expect((await request.get(`${store}/shipping`)).status()).toBe(404)
    const sitemap = await request.get(`${store}/sitemap.xml`)
    expect(await sitemap.text()).not.toMatch(/<loc>[^<]*\/shipping<\/loc>/)
    const hiddenPage = await context.newPage()
    await hiddenPage.goto(store)
    await expect(hiddenPage.locator('footer a[href="/shipping"]')).toHaveCount(0)
    await hiddenPage.close()
  } finally {
    const restored = await request.put(`${api}/auth/admin/storefront/`, { headers, data: original })
    expect(restored.ok()).toBe(true)
  }
})
