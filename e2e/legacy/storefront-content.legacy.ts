import { expect, test } from '@playwright/test'

const base = process.env.E2E_STOREFRONT_URL || 'http://127.0.0.1:3000'

test('automatic navigation follows category edits across API pages', async ({ page }) => {
  await page.route('**/api/v1/auth/storefront/', route => route.fulfill({ json: { version: 1, navigation_auto_categories: true } }))
  await page.route('**/api/v1/categories/**', route => {
    const second = new URL(route.request().url()).searchParams.get('page') === '2'
    return route.fulfill({ json: { count: 2, next: second ? null : 'next-page', results: [{ name: second ? 'دسته صفحه دوم' : 'دسته تازه مدیر', slug: second ? 'second-category' : 'edited-category' }] } })
  })
  await page.goto(base)
  const nav = page.getByRole('navigation', { name: 'دسته‌بندی محصولات', exact: true })
  await expect(nav.getByRole('link', { name: 'دسته تازه مدیر', exact: true })).toHaveAttribute('href', '/products?categories=edited-category')
  await expect(nav.getByRole('link', { name: 'دسته صفحه دوم', exact: true })).toBeVisible()
})

test('published identity, home banner and navigation replace default content', async ({ page }) => {
  await page.route('**/api/v1/auth/storefront/', route => route.fulfill({ json: {
    version: 1,
    brand: { name: 'فروشگاه آزمایشی مدیر', tagline: 'شعار تازه مدیر' },
    navigation_auto_categories: false,
    home: { hero: { title: 'بنر منتشرشده از پنل', description: 'متن تازه بنر مدیر' } },
    navigation: [{ label: 'دسته اختصاصی مدیر', href: '/products?categories=custom', accent: false, enabled: true }],
    service_navigation: [{ label: 'پیوند خدمات مدیر', href: '/contact', enabled: true }],
    footer: { description: 'توضیحات تازه پایین سایت', customer_title: 'عنوان خدمات مدیر', about_title: 'عنوان معرفی مدیر', story_label: 'داستان تازه مدیر', credit_text: 'متن پایانی مدیر' },
  } }))
  await page.goto(base)
  await expect(page.getByRole('heading', { name: 'بنر منتشرشده از پنل' })).toBeVisible()
  await expect(page.getByText('شعار تازه مدیر').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'دسته اختصاصی مدیر', exact: true }).first()).toHaveAttribute('href', '/products?categories=custom')
  await expect(page.getByText('توضیحات تازه پایین سایت', { exact: true })).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: 'پیوند خدمات مدیر', exact: true })).toHaveAttribute('href', '/contact')
  await expect(page.locator('footer').getByRole('heading', { name: 'عنوان خدمات مدیر', exact: true })).toBeVisible()
  await expect(page.locator('footer').getByText('متن پایانی مدیر', { exact: true })).toBeVisible()
})

test('published information pages and FAQ display their saved text', async ({ page }) => {
  await page.route('**/api/v1/auth/storefront/', route => route.fulfill({ json: {
    version: 1,
    pages: {
      about: { title: 'درباره فروشگاه مدیر', sections: [{ title: 'داستان تازه', body: 'این متن از تنظیمات محتوای سایت آمده است.' }] },
      faq: { items: [{ question: 'پرسش ثبت‌شده توسط مدیر؟', answer: 'پاسخ ثبت‌شده توسط مدیر.' }] },
    },
  } }))
  await page.goto(`${base}/about`)
  await expect(page.getByRole('heading', { name: 'درباره فروشگاه مدیر' })).toBeVisible()
  await expect(page.getByText('این متن از تنظیمات محتوای سایت آمده است.')).toBeVisible()
  await page.goto(`${base}/faq`)
  await expect(page.getByRole('button', { name: 'پرسش ثبت‌شده توسط مدیر؟' })).toBeVisible()
  await expect(page.getByText('پاسخ ثبت‌شده توسط مدیر.')).toBeVisible()
})

test('disabled home sections are hidden without breaking the store shell', async ({ page }) => {
  await page.route('**/api/v1/auth/storefront/', route => route.fulfill({ json: {
    version: 1, home: { hero: { enabled: false }, best_sellers: { enabled: false }, seasonal: { enabled: false }, story: { enabled: false }, testimonials: { enabled: false }, categories: [] }, benefits: [],
  } }))
  await page.goto(base)
  await expect(page.getByRole('heading', { name: 'لباس‌های کوچک، داستان‌های بزرگ', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'پرفروش‌ترین‌ها', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'کالکشن فصل', exact: true })).toHaveCount(0)
  await expect(page.locator('header')).toBeVisible()
})
