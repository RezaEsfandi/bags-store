import { test, expect } from '@playwright/test'

const base = process.env.LILA_URL || 'http://localhost:3200'

test('new and sale navigation follow the collection through links and browser history', async ({ page }) => {
  await page.goto(base + '/shop')
  const nav = page.getByRole('navigation', { name: 'منوی اصلی', exact: true })
  await nav.getByRole('link', { name: 'جدیدها', exact: true }).click()
  await expect(page).toHaveURL(/collection=new/)
  await expect(nav.getByRole('link', { name: 'جدیدها', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'فروشگاه', exact: true })).not.toHaveAttribute('aria-current', 'page')
  await nav.getByRole('link', { name: 'تخفیف‌ها', exact: true }).click()
  await expect(page).toHaveURL(/collection=sale/)
  await expect(nav.getByRole('link', { name: 'تخفیف‌ها', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.goBack()
  await expect(nav.getByRole('link', { name: 'جدیدها', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'باز کردن منو' }).click()
  await expect(page.getByRole('navigation', { name: 'منوی موبایل' }).getByRole('link', { name: 'جدیدها', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('product photo fits the available desktop height and remains usable on mobile', async ({ page }) => {
  for (const size of [{ width: 1920, height: 900 }, { width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    await page.goto(base + '/shop/bloom')
    const gallery = page.locator('.product-page .gallery-main:visible')
    await expect(gallery.locator('img')).toBeVisible()
    const geometry = await gallery.evaluate(element => {
      const rect = element.getBoundingClientRect()
      const image = element.querySelector('img')!
      return { top: rect.top, bottom: rect.bottom, height: rect.height, fit: getComputedStyle(image).objectFit, overflow: document.documentElement.scrollWidth > innerWidth }
    })
    expect(geometry.overflow).toBe(false)
    expect(geometry.fit).toBe('contain')
    if (size.width >= 1024) expect(geometry.bottom).toBeLessThanOrEqual(size.height - 32)
    else expect(geometry.height).toBeLessThanOrEqual(size.height * 0.65)
    await expect.poll(() => gallery.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await page.screenshot({ path: `test-results/lila-product-refined-${size.width}.png`, fullPage: true })
  }
})

test('page headers have compact spacing on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 })
  for (const route of ['/shop', '/cart', '/wishlist']) {
    await page.goto(base + route)
    const gap = await page.locator('.page-heading').evaluate(element => {
      const heading = element.getBoundingClientRect()
      return heading.bottom - document.querySelector('header')!.getBoundingClientRect().bottom
    })
    expect(gap).toBeLessThanOrEqual(145)
  }
})
