/**
 * e2e/auth.spec.ts
 *
 * 인증 플로우 E2E 테스트
 *
 * 시나리오:
 * 1. 로그인 성공 → 대시보드 리다이렉트
 * 2. 잘못된 비밀번호 → 에러 메시지 표시
 * 3. 빈 폼 제출 → 브라우저 validation
 * 4. 로그아웃 → 로그인 페이지 복귀
 * 5. 미인증 상태로 /dashboard 접근 → /login 리다이렉트
 */

import { test, expect } from '@playwright/test'
import { loginAs, ADMIN_CREDENTIALS } from './helpers/auth'

// 이 파일은 storageState 없이 실행 (chromium-unauthenticated project)

test.describe('인증 플로우', () => {
  test.beforeEach(async ({ page }) => {
    // 각 테스트 전 쿠키/스토리지 초기화로 미인증 상태 보장
    await page.context().clearCookies()
  })

  test('로그인 성공 → 대시보드로 이동', async ({ page }) => {
    await loginAs(page, ADMIN_CREDENTIALS)

    // 대시보드 → /dashboard/customers 리다이렉트
    await expect(page).toHaveURL(/\/dashboard\/customers/, { timeout: 10_000 })
    // 고객 관리 헤딩 존재 확인
    await expect(page.getByRole('heading', { name: /고객 관리/i }).first()).toBeVisible({
      timeout: 8_000,
    })
  })

  test('잘못된 비밀번호 → 에러 메시지 표시', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('이메일').fill(ADMIN_CREDENTIALS.email)
    await page.getByLabel('비밀번호').fill('wrong-password-12345')
    await page.getByRole('button', { name: '로그인' }).click()

    // 에러 메시지가 나타나야 한다
    await expect(
      page.locator('.error-message, [role="alert"]').filter({ hasText: /올바르지 않|로그인|실패|오류/i }).first()
    ).toBeVisible({ timeout: 8_000 })

    // 로그인 페이지에 그대로 있어야 한다
    await expect(page).toHaveURL(/\/login/)
  })

  test('존재하지 않는 이메일 → 에러 메시지 표시', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('이메일').fill('nonexistent@example.com')
    await page.getByLabel('비밀번호').fill('SomePassword123!')
    await page.getByRole('button', { name: '로그인' }).click()

    await expect(
      page.locator('.error-message, [role="alert"]').filter({ hasText: /올바르지 않|로그인|실패|오류/i }).first()
    ).toBeVisible({ timeout: 8_000 })
    await expect(page).toHaveURL(/\/login/)
  })

  test('미인증 상태로 /dashboard 접근 → /login 리다이렉트', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  test('미인증 상태로 /dashboard/customers 접근 → /login 리다이렉트', async ({ page }) => {
    await page.goto('/dashboard/customers')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  test('로그인 후 로그아웃 → 로그인 페이지 복귀', async ({ page }) => {
    await loginAs(page, ADMIN_CREDENTIALS)
    await expect(page).toHaveURL(/\/dashboard/)

    // 로그아웃 버튼 클릭
    const logoutBtn = page.getByRole('button', { name: /로그아웃/i })
    await expect(logoutBtn).toBeVisible({ timeout: 5_000 })
    await logoutBtn.click()

    // 로그인 페이지로 복귀
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  test('로그인 페이지 UI — 필수 요소 렌더링', async ({ page }) => {
    await page.goto('/login')

    await expect(page.getByLabel('이메일')).toBeVisible()
    await expect(page.getByLabel('비밀번호')).toBeVisible()
    await expect(page.getByRole('button', { name: '로그인' })).toBeVisible()
    await expect(page.getByText('CRM 시스템')).toBeVisible()
  })
})
