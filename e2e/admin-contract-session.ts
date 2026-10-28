import type { Page } from '@playwright/test'

// Only mock contract suites call this helper; live integration logins stay real.
export const contractOwner = {
  id: 1, name: 'Admin', email: 'admin@example.test', role: 'admin',
  roles: [], is_superuser: true,
}

export async function mockOwnerSession(page: Page) {
  await page.addInitScript(user => {
    localStorage.setItem('admin_token', 'contract-owner-token')
    localStorage.setItem('admin_user', JSON.stringify(user))
  }, contractOwner)
  await page.route('**/api/v1/auth/admin/me/', route => route.fulfill({ json: contractOwner }))
}
