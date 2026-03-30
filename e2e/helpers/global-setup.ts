/**
 * global-setup.ts
 *
 * Playwright setup project: 관리자로 1회 로그인 후
 * storageState를 e2e/.auth/admin.json에 저장한다.
 * 이후 모든 테스트는 이 상태를 재사용하여 로그인을 반복하지 않는다.
 */

import { test as setup, expect } from '@playwright/test'
import path from 'path'

const AUTH_FILE = path.join(__dirname, '../.auth/admin.json')

setup('관리자 로그인 storageState 저장', async ({ page }) => {
  await page.goto('/login')

  await page.getByLabel('이메일').fill(process.env.ADMIN_SEED_EMAIL ?? 'admin@google.com')
  await page.getByLabel('비밀번호').fill(process.env.ADMIN_SEED_PASSWORD ?? 'Admin1234!')
  await page.getByRole('button', { name: '로그인' }).click()

  // 대시보드로 리다이렉트 확인
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 })

  await page.context().storageState({ path: AUTH_FILE })
})
