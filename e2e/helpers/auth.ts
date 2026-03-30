/**
 * login 헬퍼 — 개별 테스트에서 직접 로그인이 필요할 때 사용
 */

import { Page, expect } from '@playwright/test'

export async function loginAs(
  page: Page,
  credentials: { email: string; password: string }
) {
  await page.goto('/login')
  await page.getByLabel('이메일').fill(credentials.email)
  await page.getByLabel('비밀번호').fill(credentials.password)
  await page.getByRole('button', { name: '로그인' }).click()
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 })
}

export const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_SEED_EMAIL ?? 'admin@google.com',
  password: process.env.ADMIN_SEED_PASSWORD ?? 'Admin1234!',
}
