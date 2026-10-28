import { test,expect,type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
const base=process.env.LILA_URL||'http://localhost:3200'
const api=process.env.E2E_API_URL||'http://127.0.0.1:8200/api/v1'
test.setTimeout(90000)
test.use({actionTimeout:15000})
test.skip(process.env.LILA_COMMERCE_E2E!=='1','Explicit development console/demo test opt-in required')
test.beforeAll(async({request})=>{
 const config=await (await request.get(api+'/auth/store-config/')).json()
 expect(config.demo_mode).toBe(true);expect(config.sms_provider).toBe('console')
})
async function login(page:Page,returnTo='/checkout'){
 const mobile='0912'+String(Math.floor(Math.random()*10000000)).padStart(7,'0')
 await page.goto(base+'/auth/login?redirect='+encodeURIComponent(returnTo))
 await page.getByLabel('شماره موبایل',{exact:true}).fill(mobile)
 await page.getByRole('button',{name:'دریافت کد تأیید',exact:true}).click()
 const code=(await page.getByTestId('development-otp').innerText()).match(/[0-9]{6}/)?.[0]
 expect(code).toBeTruthy()
 await page.getByLabel('کد تأیید شش‌رقمی',{exact:true}).fill(code!)
 await page.getByRole('button',{name:'تأیید و ورود',exact:true}).click()
 await expect(page).toHaveURL(base+returnTo)
 return mobile
}
async function guestBag(page:Page,slug:string){
 await page.goto(base+'/shop/'+slug)
 await page.locator('.purchase-panel').getByRole('button',{name:'افزودن به علاقه‌مندی‌ها',exact:true}).click()
 await page.locator('.purchase-actions').getByRole('button',{name:'افزودن به سبد خرید',exact:true}).click()
 await expect(page.getByRole('dialog')).toContainText('سبد قشنگت')
 await page.keyboard.press('Escape')
}
async function createOrder(page:Page){
 await expect(page.getByRole('heading',{name:'تکمیل خرید',exact:true})).toBeVisible()
 const items=page.getByRole('region',{name:'کالاهای سفارش',exact:true})
 await expect(items.getByTestId('checkout-item')).toHaveCount(1)
 await expect(items).toContainText('قیمت واحد')
 await expect(items).toContainText('تعداد')
 await expect.poll(()=>items.locator('img').evaluateAll(images=>images.length>0&&images.every(image=>(image as HTMLImageElement).naturalWidth>0))).toBe(true)
 for(const width of [1920,390]){
  await page.setViewportSize({width,height:900})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:`test-results/lila-checkout-refined-${width}.png`,fullPage:true})
 }
 await page.setViewportSize({width:1920,height:900})
 await page.getByLabel('نام و نام خانوادگی گیرنده',{exact:true}).fill('لیلا آزمون')
 await page.getByLabel('استان',{exact:true}).fill('تهران')
 await page.getByLabel('شهر',{exact:true}).fill('تهران')
 await page.getByLabel('کد پستی ده رقمی',{exact:true}).fill('۱۲۳۴۵۶۷۸۹۰')
 await page.locator('#checkout-address').fill('خیابان آزمون، کوچه بهار، پلاک ۲۴')
 await page.getByLabel('نشانی و اطلاعات سفارش را بررسی و تأیید می‌کنم.',{exact:true}).check()
 const responsePromise=page.waitForResponse(r=>r.url().endsWith('/orders/create_order/')&&r.request().method()==='POST')
 await page.getByRole('button',{name:'ثبت سفارش و مشاهده مبلغ نهایی',exact:true}).click()
 const response=await responsePromise
 expect(response.status()).toBe(201)
 const order=await response.json()
 await expect(page.getByRole('button',{name:'ادامه به درگاه آزمایشی',exact:true})).toBeEnabled()
 return order
}
test('OTP→guest merge→server order→verified demo payment→tracking survives reload',async({page,request})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await guestBag(page,'rose')
 await login(page)
 const order=await createOrder(page)
 expect(Number(order.subtotal)).toBeGreaterThan(0);expect(Number(order.total)).toBeGreaterThanOrEqual(Number(order.subtotal))
 await expect(page.getByTestId('checkout-item')).toHaveCount(1)
 await page.reload()
 await expect(page.getByTestId('checkout-item')).toHaveCount(1)
 await expect(page.getByTestId('checkout-item')).toContainText(order.items[0].product_name)
 await expect(page.getByRole('button',{name:'ادامه به درگاه آزمایشی',exact:true})).toBeEnabled()
 await page.getByRole('button',{name:'ادامه به درگاه آزمایشی',exact:true}).click()
 await expect(page).toHaveURL(/\/payment\/demo\?authority=/)
 await page.getByRole('button',{name:'شبیه‌سازی پرداخت موفق',exact:true}).click()
 await expect(page).toHaveURL(/\/payment\/verify\?Authority=/)
 await expect(page.getByRole('heading',{name:'پرداخت تأیید شد',exact:true})).toBeVisible()
 await page.reload()
 await expect(page.getByRole('heading',{name:'پرداخت تأیید شد',exact:true})).toBeVisible()
 const token=await page.evaluate(()=>localStorage.getItem('access_token'))
 const result=await request.get(api+'/orders/'+order.id+'/',{headers:{Authorization:'Bearer '+token}})
 const saved=await result.json();expect(saved.status).toBe('paid');expect(saved.items).toHaveLength(1)
 await page.goto(base+'/orders/'+order.id)
 await expect(page.getByRole('heading',{name:'محصولات سفارش'})).toBeVisible()
 await expect.poll(()=>page.locator('article img').evaluateAll(images=>images.every(image=>(image as HTMLImageElement).naturalWidth>0))).toBe(true)
 const credentialsFile=process.env.LILA_ADMIN_CREDENTIALS||'.local/demo-access.json'
 if(existsSync(credentialsFile)){
  const credentials=JSON.parse(readFileSync(credentialsFile,'utf8'))
  const auth=await request.post(api+'/auth/admin/login/',{data:credentials})
  expect(auth.status()).toBe(200)
  const staff=await auth.json()
  const managed=await request.get(api+'/admin/orders/'+order.id+'/',{headers:{Authorization:'Bearer '+staff.access_token}})
  expect(managed.status()).toBe(200)
  const record=await managed.json();expect(record.status).toBe('paid');expect(record.order_number).toBe(order.order_number)
 }
 await page.goto(base+'/wishlist');await expect(page.getByTestId('product-card')).toHaveCount(1)
 await page.goto(base+'/profile');await page.getByRole('button',{name:'خروج از حساب',exact:true}).click()
 await page.goto(base+'/cart');await expect(page.getByTestId('cart-item')).toHaveCount(0)
 expect(errors).toEqual([])
})
test('failed gateway keeps an unpaid order that can be retried without recreating it',async({page,request})=>{
 await guestBag(page,'moon');await login(page)
 const order=await createOrder(page)
 await page.getByRole('button',{name:'ادامه به درگاه آزمایشی',exact:true}).click()
 await page.getByRole('button',{name:'شبیه‌سازی پرداخت ناموفق',exact:true}).click()
 await expect(page.getByRole('heading',{name:/بدون تأیید پرداخت|هنوز تأیید نشده/})).toBeVisible()
 await page.goto(base+'/orders/'+order.id)
 await page.getByRole('button',{name:/پرداخت.*سفارش|پرداخت آزمایشی/}).click()
 await expect(page).toHaveURL(/\/payment\/demo\?authority=/)
 await page.getByRole('button',{name:'شبیه‌سازی پرداخت موفق',exact:true}).click()
 await expect(page.getByRole('heading',{name:'پرداخت تأیید شد',exact:true})).toBeVisible()
 const token=await page.evaluate(()=>localStorage.getItem('access_token'))
 const orders=await (await request.get(api+'/orders/',{headers:{Authorization:'Bearer '+token}})).json()
 expect(orders.count).toBe(1)
})
