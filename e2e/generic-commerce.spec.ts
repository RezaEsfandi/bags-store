import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const storefront = process.env.E2E_STOREFRONT_URL || 'http://127.0.0.1:3100'
const admin = process.env.E2E_ADMIN_URL || 'http://127.0.0.1:3102'
const content = JSON.parse(readFileSync('backend/accounts/storefront_defaults.json', 'utf8'))

async function mockProduct(page: import('@playwright/test').Page, colored = false, mixed = false) {
  await page.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    const body = path.endsWith('/auth/storefront/') ? content : path.endsWith('/products/plain-bag/') ? {
      id: 101, name: 'کیف روزمره', slug: 'plain-bag', description: 'توضیحات محصول', base_price: 500,
      specifications: { 'جنس': 'چرم', 'ابعاد': '۲۰ در ۳۰ سانتی‌متر' },
      variants: [{ id: 201, sku: 'BAG-1', price: 450, available_stock: 3, is_active: true,
        size: null, color: colored ? { id: 1, name: 'مشکی', hex_code: '#000000' } : null },
        ...(mixed ? [{ id: 202, sku: 'BLACK-BAG', price: 500, available_stock: 2, is_active: true,
          size: null, color: { id: 1, name: 'مشکی', hex_code: '#000000' } }] : [])],
      images: [],
    } : path.endsWith('/auth/store-config/') ? { demo_mode: true } : { count: 0, results: [] }
    return route.fulfill({ json: body })
  })
}

test('optionless product can be purchased without fake size or color', async ({ page }) => {
  await mockProduct(page)
  await page.goto(`${storefront}/products/plain-bag`)
  const panel = page.getByRole('region', { name: 'انتخاب و خرید محصول' })
  await expect(panel.locator('fieldset')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true })).toBeEnabled()
  await panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items?.[0]?.variantId)).toBe(201)
  await page.getByRole('tab', { name: 'مشخصات', exact: true }).click()
  await expect(page.getByText('۲۰ در ۳۰ سانتی‌متر', { exact: true })).toBeVisible()
})

test('color-only product requires its actual color and no size selection', async ({ page }) => {
  await mockProduct(page, true)
  await page.goto(`${storefront}/products/plain-bag`)
  const panel = page.getByRole('region', { name: 'انتخاب و خرید محصول' })
  const buy = panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true })
  await expect(buy).toBeDisabled()
  await panel.getByRole('button', { name: 'رنگ مشکی' }).click()
  await expect(buy).toBeEnabled()
  await expect(panel.getByRole('button', { name: /^سایز / })).toHaveCount(0)
})

test('mixed optional choices can return to the persisted default variant', async ({ page }) => {
  await mockProduct(page, false, true)
  await page.goto(`${storefront}/products/plain-bag`)
  const panel = page.getByRole('region', { name: 'انتخاب و خرید محصول' })
  await panel.getByRole('button', { name: 'رنگ مشکی' }).click()
  await panel.getByRole('button', { name: 'رنگ پیش‌فرض', exact: true }).click()
  await panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cart-storage') || '{}').state?.items?.[0]?.variantId)).toBe(201)
})

test('admin creates an optionless product and edits specifications with labelled fields', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', 'mock-admin-token')
    localStorage.setItem('admin_user', JSON.stringify({ id: 1, name: 'مدیر', role: 'admin' }))
  })
  let submitted: string | null = null
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/admin/products/') && route.request().method() === 'POST') {
      submitted = route.request().postData()
      return route.fulfill({ status: 201, json: { id: 101 } })
    }
    return route.fulfill({ json: { count: 1, results: path.endsWith('/admin/categories/') ? [{ id: 1, name: 'کیف' }] : [] } })
  })
  await page.goto(`${admin}/products/add`)
  await page.getByPlaceholder('نام محصول را وارد کنید').fill('کیف روزمره')
  await page.getByPlaceholder('توضیحات کامل محصول را وارد کنید').fill('توضیحات محصول نمونه')
  await page.locator('select').first().selectOption('1')
  await page.getByPlaceholder('مثال: 100000').first().fill('500')
  await page.getByRole('button', { name: 'افزودن ویژگی' }).click()
  await page.getByLabel('نام ویژگی 1', { exact: true }).fill('جنس')
  await page.getByLabel('مقدار ویژگی 1', { exact: true }).fill('چرم')
  await page.getByLabel('قیمت تنوع 1', { exact: true }).fill('450')
  await page.getByLabel('موجودی تنوع 1', { exact: true }).fill('0')
  await page.getByLabel('SKU تنوع 1', { exact: true }).fill('BAG-1')
  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'ذخیره محصول', exact: true }).click()
  await expect.poll(() => submitted).not.toBeNull()
  expect(submitted).toContain('"size":null')
  expect(submitted).toContain('"color":null')
  expect(submitted).toContain('"جنس":"چرم"')
})
