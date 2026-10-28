import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const api = process.env.E2E_API_URL || 'http://127.0.0.1:8200/api/v1'
const admin = process.env.E2E_ADMIN_URL || 'http://localhost:3202'
test.skip(process.env.LILA_COMMERCE_E2E !== '1', 'Explicit isolated development opt-in required')

test('owner creates scoped staff; direct links and API cannot bypass roles or later revocation', async ({page,request}) => {
  test.setTimeout(90000)
  const config = await (await request.get(api+'/auth/store-config/')).json()
  expect(config.demo_mode).toBe(true)
  const credentials = JSON.parse(readFileSync(process.env.LILA_ADMIN_CREDENTIALS || '.local/demo-access.json','utf8'))
  const ownerLogin = await request.post(api+'/auth/admin/login/',{data:credentials})
  expect(ownerLogin.status()).toBe(200)
  const owner = await ownerLogin.json()
  const headers = {Authorization:'Bearer '+owner.access_token}
  const suffix = Date.now().toString().slice(-7)
  const email = `staff-${suffix}@example.test`
  const password = 'Lab-only-'+suffix+'-k7R!Q2sV'
  const response = await request.post(api+'/auth/admin/staff/',{headers,data:{mobile:'0935'+suffix,email,password,full_name:'همکار آزمایش',roles:['inventory']}})
  expect(response.status()).toBe(201)
  const staff = await response.json()
  try {
    await page.goto(admin+'/login')
    await page.getByLabel('ایمیل',{exact:true}).fill(email)
    await page.getByLabel('رمز عبور',{exact:true}).fill(password)
    await page.getByRole('button',{name:'ورود به پنل',exact:true}).click()
    await expect(page).toHaveURL(admin+'/products')
    await expect(page.locator('aside').getByRole('link',{name:'سفارش‌ها',exact:true})).toHaveCount(0)
    await page.goto(admin+'/orders')
    await expect(page.getByRole('heading',{name:'دسترسی مجاز نیست',exact:true})).toBeVisible()
    const token = await page.evaluate(()=>localStorage.getItem('admin_token'))
    expect((await request.get(api+'/admin/orders/',{headers:{Authorization:'Bearer '+token}})).status()).toBe(403)
    expect((await request.patch(api+'/auth/admin/staff/'+staff.id+'/',{headers:{Authorization:'Bearer '+token},data:{roles:['orders']}})).status()).toBe(403)
    expect((await request.patch(api+'/auth/admin/staff/'+staff.id+'/',{headers,data:{roles:[]}})).status()).toBe(200)
    await page.goto(admin+'/products')
    await expect(page.getByRole('heading',{name:'دسترسی مجاز نیست',exact:true})).toBeVisible()
    expect((await request.get(api+'/admin/products/',{headers:{Authorization:'Bearer '+token}})).status()).toBe(403)
    await page.goto(admin+'/no-access')
    await expect(page.getByRole('heading',{name:'دسترسی مجاز نیست',exact:true})).toBeVisible()
  } finally {
    const disabled = await request.patch(api+'/auth/admin/staff/'+staff.id+'/',{headers,data:{is_active:false,roles:[]}})
    expect(disabled.status()).toBe(200)
  }
})
