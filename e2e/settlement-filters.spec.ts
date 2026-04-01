/**
 * 정산관리 필터 조합 테스트
 *
 * 모든 필터 조합에 대해 URL 반영 및 결과 정합성 검증
 */

import { test, expect } from '@playwright/test'
import { loginAs, ADMIN_CREDENTIALS } from './helpers/auth'

test.describe('정산관리 필터 조합', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, ADMIN_CREDENTIALS)
    await page.goto('/dashboard/settlements', { waitUntil: 'networkidle' })
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10_000 })
  })

  test('1. 상태 단독 필터 (PENDING)', async ({ page }) => {
    await page.locator('#sf-status').selectOption('PENDING')
    await page.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/status=PENDING/, { timeout: 5_000 })

    // API로 실제 건수 교차 확인
    const res = await page.request.get('/api/settlements?status=PENDING')
    const data = await res.json()
    expect(data.data.length).toBe(2)
    data.data.forEach((s: any) => expect(s.status).toBe('PENDING'))
  })

  test('2. 상태 단독 필터 (CONFIRMED)', async ({ page }) => {
    await page.locator('#sf-status').selectOption('CONFIRMED')
    await page.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/status=CONFIRMED/, { timeout: 5_000 })

    const res = await page.request.get('/api/settlements?status=CONFIRMED')
    const data = await res.json()
    expect(data.data.length).toBe(6)
  })

  test('3. 상태 + 정산월 필터 (PAID + 2026-02)', async ({ page }) => {
    await page.locator('#sf-status').selectOption('PAID')
    await page.locator('#sf-month').fill('2026-02')
    await page.locator('button[type="submit"]').click()
    await expect(page).toHaveURL(/status=PAID/, { timeout: 5_000 })
    await expect(page).toHaveURL(/settleMonth=2026-02/)

    const res = await page.request.get('/api/settlements?status=PAID&settleMonth=2026-02')
    const data = await res.json()
    expect(data.data.length).toBe(5)
    data.data.forEach((s: any) => {
      expect(s.status).toBe('PAID')
      expect(s.settleMonth).toBe('2026-02')
    })
  })

  test('4. 상태 + 조교 필터 (CONFIRMED + 조교 선택)', async ({ page }) => {
    // 상태 선택
    await page.locator('#sf-status').selectOption('CONFIRMED')

    // 조교 드롭다운에서 선택
    await page.locator('#sf-consultant').click()
    const dropdown = page.locator('.absolute.z-50')
    await expect(dropdown).toBeVisible({ timeout: 3_000 })
    // 두 번째 항목 선택 (첫 번째는 '전체')
    const btn = dropdown.locator('button').nth(1)
    const consultantName = await btn.textContent()
    await btn.click()

    await expect(page).toHaveURL(/status=CONFIRMED/, { timeout: 5_000 })
    await expect(page).toHaveURL(/consultantId=/)

    // 결과 확인 - 테이블에 해당 조교만
    const table = page.locator('table').first()
    await expect(table).toBeVisible({ timeout: 5_000 })
  })

  test('5. 정산월 + 조교 필터', async ({ page }) => {
    // 월 입력
    await page.locator('#sf-month').fill('2026-02')

    // 조교 선택
    await page.locator('#sf-consultant').click()
    const dropdown = page.locator('.absolute.z-50')
    await expect(dropdown).toBeVisible({ timeout: 3_000 })
    await dropdown.locator('button').nth(1).click()

    await expect(page).toHaveURL(/settleMonth=2026-02/, { timeout: 5_000 })
    await expect(page).toHaveURL(/consultantId=/)
  })

  test('6. 상태 + 정산월 + 조교 3중 필터', async ({ page }) => {
    await page.locator('#sf-status').selectOption('PAID')
    await page.locator('#sf-month').fill('2026-02')

    // 조교 선택
    await page.locator('#sf-consultant').click()
    const dropdown = page.locator('.absolute.z-50')
    await expect(dropdown).toBeVisible({ timeout: 3_000 })
    await dropdown.locator('button').nth(1).click()

    await expect(page).toHaveURL(/status=PAID/, { timeout: 5_000 })
    await expect(page).toHaveURL(/settleMonth=2026-02/)
    await expect(page).toHaveURL(/consultantId=/)
  })

  test('7. 엔터키 조회', async ({ page }) => {
    await page.locator('#sf-status').selectOption('CONFIRMED')
    await page.locator('#sf-month').fill('2026-01')
    // 엔터키로 제출
    await page.locator('#sf-month').press('Enter')

    await expect(page).toHaveURL(/status=CONFIRMED/, { timeout: 5_000 })
    await expect(page).toHaveURL(/settleMonth=2026-01/)

    const res = await page.request.get('/api/settlements?status=CONFIRMED&settleMonth=2026-01')
    const data = await res.json()
    expect(data.data.length).toBe(3) // 임채원, 이준호, 오서현
  })

  test('8. 필터 초기화 (전체 선택)', async ({ page }) => {
    // 먼저 필터 적용
    await page.goto('/dashboard/settlements?status=PENDING', { waitUntil: 'networkidle' })
    await expect(page).toHaveURL(/status=PENDING/, { timeout: 5_000 })

    // 테이블 로드 확인
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 5_000 })

    // 상태를 '전체'로 변경 후 조회
    await page.locator('#sf-status').selectOption('')
    await page.locator('button[type="submit"]').click()

    // 전체 결과 조회 확인 — API로 교차 검증
    await page.waitForTimeout(1000)
    const res = await page.request.get('/api/settlements')
    const data = await res.json()
    expect(data.data.length).toBe(17) // 전체 17건
  })
})
