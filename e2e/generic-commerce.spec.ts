import { contractOwner, mockOwnerSession } from './admin-contract-session'
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const storefront = process.env.E2E_STOREFRONT_URL || 'http://127.0.0.1:3100'
const admin = process.env.E2E_ADMIN_URL || 'http://127.0.0.1:3102'

async function mockProduct(page: import('@playwright/test').Page, colored = false, mixed = false) {
  // SSR and browser must see the same real disposable fixture, not page.route mocks.
  const api = process.env.E2E_API_URL || 'http://127.0.0.1:18300/api/v1'
  const values = Object.fromEntries(readFileSync(process.env.E2E_PRODUCTION_ENV || '.local/ci-production.env','utf8').split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => { const at=line.indexOf('='); return [line.slice(0,at),line.slice(at+1)] }))
  const auth = await page.request.post(api+'/auth/admin/login/',{data:{email:values.BOOTSTRAP_ADMIN_EMAIL,password:values.BOOTSTRAP_ADMIN_PASSWORD}})
  expect(auth.status()).toBe(200)
  const headers = { Authorization:'Bearer '+(await auth.json()).access_token }
  const config = await (await page.request.get(api+'/auth/store-config/')).json()
  expect(config.demo_mode).toBe(false)
  const categories = await (await page.request.get(api+'/categories/')).json()
  const category = (categories.results || categories)[0].id
  const suffix = Date.now().toString()+'-'+Math.random().toString(16).slice(2,7)
  const colorResponse = await page.request.post(api+'/colors/',{headers,data:{name:'مشکی '+suffix,hex_code:'#000000',is_active:true}})
  expect(colorResponse.status()).toBe(201)
  const color = await colorResponse.json()
  const response = await page.request.post(api+'/admin/products/',{headers,data:{name:'کیف آزمایشی',slug:'contract-'+suffix,category,base_price:500,description:'توضیحات محصول',specifications:{material:'چرم',dimensions:'۲۰ در ۳۰ سانتی‌متر'},is_active:true,variants:[{sku:'BAG-'+suffix,price:450,stock_quantity:3,is_active:true,size:null,color:colored?color.id:null},...(mixed?[{sku:'BLACK-'+suffix,price:500,stock_quantity:2,is_active:true,size:null,color:color.id}]:[])]}})
  expect(response.status()).toBe(201)
  const product = await response.json()
  await page.goto(`${storefront}/shop/${product.slug}`)
  const panel = page.locator('.purchase-panel')
  await expect(panel.getByRole('heading', { name: product.name, exact: true })).toBeVisible()
  const published = await (await page.request.get(api+'/products/'+product.slug+'/')).json()
  const intended=published.variants.find((variant:any)=>colored?variant.color?.id===color.id:!variant.color&&!variant.size)
  expect(intended,'The fixture must expose its intended option').toBeTruthy()
  return { panel, variantId:intended.id, colorName:color.name }
}

async function savedVariant(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const row=JSON.parse(localStorage.getItem('lila-commerce-v2') || '{}').state?.cart?.[0]
    return row?.colorId
  })
}

test('optionless product can be purchased without fake size or color', async ({ page }) => {
  const { panel, variantId } = await mockProduct(page)
  await expect(panel.getByRole('button', { name: 'بدون رنگ', exact: true })).toBeVisible()
  await expect(panel.locator('.variant-picker button')).toHaveCount(1)
  const buy = panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true })
  await expect(buy).toBeEnabled()
  await buy.click()
  await expect.poll(() => savedVariant(page)).toBe('variant-'+variantId)
  await page.keyboard.press('Escape')
  await expect(panel.getByText('۲۰ در ۳۰ سانتی‌متر', { exact: true })).toBeVisible()
})

test('color-only product selects its actual color without fabricating a size', async ({ page }) => {
  const { panel, variantId, colorName } = await mockProduct(page, true)
  await expect(panel.getByRole('button', { name: colorName, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.locator('.variant-picker button')).toHaveCount(1)
  await panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true }).click()
  await expect.poll(() => savedVariant(page)).toBe('variant-'+variantId)
})

test('mixed optional choices can return to the persisted default variant', async ({ page }) => {
  const { panel, variantId, colorName } = await mockProduct(page, false, true)
  await panel.getByRole('button', { name: colorName, exact: true }).click()
  await panel.getByRole('button', { name: 'بدون رنگ', exact: true }).click()
  await panel.getByRole('button', { name: 'افزودن به سبد خرید', exact: true }).click()
  await expect.poll(() => savedVariant(page)).toBe('variant-'+variantId)
})

test('admin creates an optionless product and edits specifications with labelled fields', async ({ page }) => {
  await mockOwnerSession(page)
  let submitted: string | null = null
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/auth/admin/me/')) return route.fulfill({ json: contractOwner })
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
