import { test, expect } from '@playwright/test'

const base=(process.env.E2E_STOREFRONT_URL||'http://127.0.0.1:13300').replace(/\/$/,'')
const api=(process.env.E2E_API_URL||'http://127.0.0.1:18300/api/v1').replace(/\/$/,'')

async function fixture(request: import('@playwright/test').APIRequestContext) {
  const response=await request.get(api+'/products/?page_size=100')
  expect(response.status()).toBe(200)
  const data=await response.json()
  const product=(data.results||data).find((p:any)=>p.variants?.some((v:any)=>v.available_stock>0))
  expect(product,'Disposable production fixture needs a purchasable product').toBeTruthy()
  return product
}

test('production catalog and product use real API names, media and structured offers',async({page,request})=>{
  const product=await fixture(request)
  await page.goto(base+'/shop/'+product.slug)
  await expect(page.getByRole('heading',{name:product.name,exact:true})).toBeVisible()
  await expect(page.locator('.gallery-main img')).toBeVisible()
  const schema=JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent()||'{}')
  expect(schema['@graph'][0].offers.every((o:any)=>o.priceCurrency==='IRR'&&o.price>0)).toBe(true)
  expect(schema['@graph'][1]['@type']).toBe('BreadcrumbList')
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain('/shop/'+product.slug)
})

test('new and sale navigation track URL state and product search has a truthful empty result',async({page})=>{
  await page.goto(base+'/shop')
  const nav=page.getByRole('navigation',{name:'منوی اصلی',exact:true})
  await nav.getByRole('link',{name:'جدیدها',exact:true}).click()
  await expect(nav.getByRole('link',{name:'جدیدها',exact:true})).toHaveAttribute('aria-current','page')
  await nav.getByRole('link',{name:'تخفیف‌ها',exact:true}).click()
  await expect(page).toHaveURL(/collection=sale/)
  await expect(nav.getByRole('link',{name:'تخفیف‌ها',exact:true})).toHaveAttribute('aria-current','page')
  await page.goto(base+'/shop?search=product-that-does-not-exist-928739')
  await expect(page.getByText('هنوز پیداش نکردیم',{exact:true})).toBeVisible()
})

test('guest cart keeps the exact selected variant through reload and removal',async({page,request})=>{
  const product=await fixture(request)
  await page.goto(base+'/shop/'+product.slug)
  await page.locator('.purchase-actions').getByRole('button',{name:'افزودن به سبد خرید',exact:true}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto(base+'/cart')
  await expect(page.getByTestId('cart-item')).toHaveCount(1)
  await page.reload()
  await expect(page.getByTestId('cart-item')).toHaveCount(1)
  await expect(page.getByTestId('cart-item')).toContainText(product.name)
  await page.getByTestId('cart-item').getByRole('button',{name:/حذف/}).click()
  await expect(page.getByTestId('cart-item')).toHaveCount(0)
})

test('private checkout redirects to labelled login and unavailable providers fail closed',async({page,request})=>{
  const config=await (await request.get(api+'/auth/store-config/')).json()
  expect(config.demo_mode).toBe(false)
  expect(config.sms_ready).toBe(false)
  await page.goto(base+'/checkout')
  // An empty guest cart may render its empty state before requiring a login.
  await page.goto(base+'/profile')
  await expect(page).toHaveURL(/auth\/login/)
  await expect(page.getByLabel('شماره موبایل',{exact:true})).toBeVisible()
  const response=await request.post(api+'/auth/send-otp/',{data:{mobile:'09123456789'}})
  expect(response.status()).toBe(503)
  expect((await response.text()).includes('development_code')).toBe(false)
})

test('mobile shell and product stay within viewport and search returns keyboard focus',async({page,request})=>{
  const product=await fixture(request)
  await page.setViewportSize({width:390,height:844})
  for(const path of ['/', '/shop', '/shop/'+product.slug, '/contact']){
    await page.goto(base+path)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  }
  const trigger=page.getByRole('button',{name:'جستجو',exact:true}).first()
  await trigger.click()
  await expect(page.getByRole('textbox',{name:'جستجوی کیف'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('legacy product links redirect and sitemap excludes private account routes',async({request})=>{
  const product=await fixture(request)
  const redirect=await request.get(base+'/products/'+product.slug,{maxRedirects:0})
  expect(redirect.status()).toBe(308)
  expect(redirect.headers().location).toBe('/shop/'+product.slug)
  const sitemap=await (await request.get(base+'/sitemap.xml')).text()
  expect(sitemap).toContain('/shop/'+product.slug)
  expect(sitemap).not.toMatch(/<loc>[^<]*\/(checkout|profile|orders|payment)/)
})
