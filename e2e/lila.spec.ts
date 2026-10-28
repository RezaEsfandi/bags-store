import { test, expect, type Page } from '@playwright/test'

const base = process.env.LILA_URL || 'http://localhost:3200'

async function showRemainingCatalogProducts(page: Page) {
  const cards = page.locator('.catalog-product-grid').getByTestId('product-card')
  await expect(cards.first()).toBeVisible()
  const more = page.getByRole('button', { name: 'نمایش کیف‌های بیشتر', exact: true })
  while (await more.isVisible()) {
    const previousCount = await cards.count()
    await more.click()
    await expect(cards).not.toHaveCount(previousCount)
  }
}
test('LILA homepage renders the editorial sections and search works', async ({
  page,
}) => {
  await page.goto(base)
  await expect(
    page.getByRole('heading', { name: 'کیف‌هایی برای هر حال‌وهوات' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'تازه رسیدن!' })).toBeVisible()
  await page.getByRole('button', { name: 'جستجو', exact: true }).first().click()
  await page.getByPlaceholder('دنبال چه کیفی می‌گردی؟').fill('لاسی')
  await expect(
    page.getByRole('dialog').getByRole('link', { name: 'کیف دوشی لاسی' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'جستجو', exact: true }).first(),
  ).toBeFocused()
})
test('URL filters, wishlist, cart variants and persistence work', async ({
  page,
}) => {
  await page.goto(`${base}/shop?color=lilac&category=shoulder`)
  await expect(page.getByTestId('product-card')).not.toHaveCount(0)
  await page.goto(`${base}/shop/rose`)
  await page.getByRole('button', { name: 'کرم', exact: true }).click()
  await page
    .locator('.purchase-panel')
    .getByRole('button', { name: 'افزودن به علاقه‌مندی‌ها', exact: true })
    .click()
  await page
    .getByRole('button', { name: 'افزودن به سبد خرید', exact: true })
    .first()
    .click()
  await expect(page.getByRole('dialog')).toContainText('کیف مجلسی رُز')
  await page.keyboard.press('Escape')
  await page.reload()
  await page.goto(`${base}/wishlist`)
  await expect(page.getByTestId('product-card')).toHaveCount(1)
  await page.goto(`${base}/cart`)
  await expect(page.getByRole('heading', { name: 'سبد خریدت' })).toBeVisible()
  await expect(page.getByTestId('cart-item')).toHaveCount(1)
  await page.getByRole('button', { name: 'افزایش تعداد' }).click()
  await expect(page.getByTestId('cart-quantity')).toHaveText('۲')
  await page.reload()
  await expect(page.getByTestId('cart-quantity')).toHaveText('۲')
  await page.getByRole('link', { name: 'ادامهٔ خرید', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'برای تکمیل خرید وارد شوید' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'ورود و ادامه خرید' })).toHaveAttribute('href', '/auth/login?redirect=%2Fcheckout')
})
test('responsive pages fit all requested viewports with no broken images', async ({
  page,
}) => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(base)
    await page.locator('footer').scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy()
    expect(
      await page
        .locator('img')
        .evaluateAll((images) =>
          images
            .filter((i) => i.complete && i.naturalWidth === 0)
            .map((i) => i.src),
        ),
    ).toEqual([])
    await page.evaluate(() => {
      document.activeElement instanceof HTMLElement &&
        document.activeElement.blur()
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await page.screenshot({
      path: `test-results/lila-home-${width}.png`,
      fullPage: true,
    })
  }
})

test('catalog controls update URL and can recover from empty results', async ({
  page, request,
}) => {
  const catalog = await (await request.get((process.env.E2E_API_URL || 'http://127.0.0.1:8200/api/v1') + '/products/')).json()
  const count = catalog.count ?? catalog.length
  await page.goto(`${base}/shop`)
  await expect(page.getByTestId('product-card')).toHaveCount(Math.min(12, count))
  expect(await page.locator('.catalog-sidebar').evaluate(sidebar=>{
    const bounds=sidebar.getBoundingClientRect()
    return Array.from(sidebar.querySelectorAll('.filter-colors button')).every(button=>{const rect=button.getBoundingClientRect();return rect.left>=bounds.left-1&&rect.right<=bounds.right+1})
  })).toBeTruthy()
  await page.getByRole('button', { name: 'فیلتر رنگ یاسی' }).click()
  await expect(page).toHaveURL(/color=lilac/)
  await page
    .getByRole('combobox', { name: 'مرتب‌سازی' })
    .selectOption('price-asc')
  await expect(page).toHaveURL(/sort=price-asc/)
  await page
    .getByRole('combobox', { name: 'جنس کیف', exact: true })
    .selectOption('ساتن')
  await expect(
    page.getByRole('heading', { name: 'هنوز پیداش نکردیم' }),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'پاک کردن فیلترها', exact: true })
    .click()
  await expect(page.getByTestId('product-card')).toHaveCount(Math.min(12, count))
  await page.getByRole('textbox', { name: 'جستجو در فروشگاه' }).fill('قلبی')
  await page
    .getByRole('button', { name: 'جستجوی محصولات', exact: true })
    .click()
  await expect(page.getByTestId('product-card')).toHaveCount(1)
  await page.screenshot({
    path: 'test-results/lila-shop-filtered.png',
    fullPage: true,
  })
})
test('mobile navigation, filter drawer, quick view and gallery are usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base)
  await page.getByRole('button', { name: 'باز کردن منو' }).click()
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'فروشگاه', exact: true })
    .click()
  await expect(
    page.getByRole('heading', { name: 'کیفت رو پیدا کن', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: /فیلترها/ }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'فیلتر رنگ صورتی' })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /دیدن .* کیف/ })
    .click()
  await expect(page).toHaveURL(/color=pink/)
  await showRemainingCatalogProducts(page)
  await page.getByRole('button', { name: 'مشاهده سریع کیف مجلسی رُز' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'افزودن به سبد خرید', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.getByRole('dialog')).toContainText('سبد قشنگت')
  await page.keyboard.press('Escape')
  await page.goto(`${base}/shop/rose`)
  await page.getByRole('button', { name: 'تصویر بعدی' }).click()
  await expect(
    page.getByAltText('کیف مجلسی رُز، جزئیات بافت و طراحی'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'بزرگ‌نمایی تصویر' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'یاسی، ناموجود', exact: true }).click()
  await expect(
    page
      .locator('.purchase-actions')
      .getByRole('button', { name: 'افزودن به سبد خرید', exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole('status').filter({ hasText: 'این رنگ فعلاً موجود نیست' }),
  ).toBeVisible()
  await page.screenshot({
    path: 'test-results/lila-product-mobile.png',
    fullPage: true,
  })
})
test('required routes have no runtime errors or overflow and invalid slugs render 404', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of [
      '/shop',
      '/shop/rose',
      '/category/shoulder',
      '/wishlist',
      '/cart',
      '/checkout',
      '/about',
      '/products/lilac',
    ]) {
      const response = await page.goto(base + route)
      expect(response?.status()).toBe(200)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy()
    }
  }
  await page.goto(`${base}/shop/bloom`)
  await expect(
    page
      .locator('.purchase-actions')
      .getByRole('button', { name: 'افزودن به سبد خرید', exact: true }),
  ).toBeDisabled()
  expect(errors).toEqual([])
  await page.goto(`${base}/shop/does-not-exist`)
  await expect(
    page.getByRole('heading', { name: 'این مسیر به کیفت نمی‌رسه!' }),
  ).toBeVisible()
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toHaveAttribute('content', /noindex/)
  expect(
    errors.filter((message) => !message.includes('status of 404')),
  ).toEqual([])
})

test('search Enter navigates to results and rapid filter changes compose', async ({
  page,
}) => {
  await page.goto(base)
  await page.getByRole('button', { name: 'جستجو', exact: true }).click()
  await page.getByPlaceholder('دنبال چه کیفی می‌گردی؟').fill('کیف دوشی لاسی')
  await page.getByPlaceholder('دنبال چه کیفی می‌گردی؟').press('Enter')
  await expect(page).toHaveURL(/\/shop\?search=/)
  await expect(page.getByTestId('product-card')).toHaveCount(1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${base}/shop`)
  await page.getByRole('button', { name: 'فیلترها', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'فیلتر رنگ یاسی' })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('spinbutton', { name: 'حداقل قیمت' })
    .fill('1200000')
  await expect(page).toHaveURL(/color=lilac/)
  await expect(page).toHaveURL(/min=1200000/)
  await expect(
    page.getByRole('dialog').getByRole('button', { name: 'فیلتر رنگ یاسی' }),
  ).toHaveAttribute('aria-pressed', 'true')
})
test('quick view to cart restores a connected keyboard target', async ({
  page,
}) => {
  await page.goto(base + '/shop')
  await showRemainingCatalogProducts(page)
  await page.getByRole('button', { name: 'مشاهده سریع کیف مجلسی رُز' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'افزودن به سبد خرید', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toContainText('سبد قشنگت')
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('button', { name: 'باز کردن سبد خرید', exact: true }),
  ).toBeFocused()
})
