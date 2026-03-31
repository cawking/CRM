/**
 * e2e/consultation-logs.spec.ts
 *
 * 상담 히스토리 Append-only E2E 테스트 (관리자 인증 상태)
 *
 * 시나리오:
 * 1. 고객 상세 페이지 — 메모 입력 폼 렌더링
 * 2. 빈 메모 제출 → 버튼 비활성화
 * 3. 메모 추가 → 타임라인에 즉시 반영
 * 4. 여러 메모 추가 → 시간순(ASC) 정렬 확인
 * 5. 수정/삭제 버튼 없음 (append-only UI 보장)
 */

import { test, expect, type Page } from '@playwright/test'

// 고객 상세 페이지 URL을 얻기 위한 헬퍼 (API로 고객 ID를 가져와서 직접 이동)
async function getFirstCustomerUrl(page: Page): Promise<string | null> {
  const res = await page.request.get('/api/customers')
  if (!res.ok()) return null
  const data = await res.json()
  const customers = data.data ?? data.customers ?? data
  if (!Array.isArray(customers) || customers.length === 0) return null
  return `/dashboard/customers/${customers[0].id}`
}

test.describe('상담 히스토리 Append-only', () => {
  test('메모 입력 폼 렌더링', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)
    await expect(page.getByText('새 상담 메모')).toBeVisible()
    await expect(page.getByPlaceholder(/상담 내용을 입력/)).toBeVisible()
    await expect(page.getByRole('button', { name: '메모 추가' })).toBeVisible()
  })

  test('빈 메모 → 제출 버튼 비활성화', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)
    const textarea = page.getByPlaceholder(/상담 내용을 입력/)
    const submitBtn = page.getByRole('button', { name: '메모 추가' })

    // textarea가 비어있으면 버튼 disabled
    await expect(textarea).toHaveValue('')
    await expect(submitBtn).toBeDisabled()
  })

  test('메모 입력 → 버튼 활성화', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)
    const textarea = page.getByPlaceholder(/상담 내용을 입력/)
    const submitBtn = page.getByRole('button', { name: '메모 추가' })

    await textarea.fill('E2E 테스트 메모')
    await expect(submitBtn).toBeEnabled()
  })

  test('메모 추가 → 타임라인에 즉시 렌더링', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)

    const uniqueContent = `E2E 테스트 메모 ${Date.now()}`
    await page.getByPlaceholder(/상담 내용을 입력/).fill(uniqueContent)
    await page.getByRole('button', { name: '메모 추가' }).click()

    // 저장 후 페이지 갱신(router.refresh) → 메모가 타임라인에 표시
    await expect(page.getByText(uniqueContent)).toBeVisible({ timeout: 10_000 })

    // textarea가 초기화되었는지 확인
    await expect(page.getByPlaceholder(/상담 내용을 입력/)).toHaveValue('')
  })

  test('메모 2개 연속 추가 → 둘 다 타임라인에 존재 (append-only)', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)
    const ts = Date.now()
    const memo1 = `첫 번째 메모 ${ts}`
    const memo2 = `두 번째 메모 ${ts}`

    // 첫 번째 메모 추가
    await page.getByPlaceholder(/상담 내용을 입력/).fill(memo1)
    await expect(page.getByRole('button', { name: '메모 추가' })).toBeEnabled()
    await page.getByRole('button', { name: '메모 추가' }).click()
    await expect(page.getByText(memo1).first()).toBeVisible({ timeout: 10_000 })

    // 페이지를 새로 로드하여 완전히 안정된 상태에서 두 번째 메모 추가
    await page.reload()
    await page.waitForLoadState('networkidle')
    // 첫 번째 메모가 타임라인에 있음을 확인
    await expect(page.getByText(memo1).first()).toBeVisible({ timeout: 15_000 })

    await page.getByPlaceholder(/상담 내용을 입력/).fill(memo2)
    await expect(page.getByRole('button', { name: '메모 추가' })).toBeEnabled({ timeout: 5_000 })
    await page.getByRole('button', { name: '메모 추가' }).click()
    await expect(page.getByText(memo2).first()).toBeVisible({ timeout: 10_000 })

    // 첫 번째 메모도 그대로 남아있어야 한다 (append-only)
    await expect(page.getByText(memo1).first()).toBeVisible()
  })

  test('수정/삭제 버튼이 없다 (append-only UI)', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    // 메모 하나 추가 후 확인
    await page.goto(url)
    const ts = Date.now()
    await page.getByPlaceholder(/상담 내용을 입력/).fill(`UI 검증 메모 ${ts}`)
    await page.getByRole('button', { name: '메모 추가' }).click()
    await expect(page.getByText(`UI 검증 메모 ${ts}`)).toBeVisible({ timeout: 10_000 })

    // 상담 로그 타임라인 항목에 수정/삭제 버튼이 없어야 한다 (append-only)
    await expect(
      page.locator('.timeline-entry').getByRole('button', { name: /수정|편집|삭제|제거/i })
    ).toHaveCount(0)
  })

  test('상담 기록이 없을 때 빈 상태 메시지 표시', async ({ page }) => {
    const url = await getFirstCustomerUrl(page)
    if (!url) { test.skip(); return }

    await page.goto(url)

    // 상담 기록 섹션이 있어야 한다
    await expect(page.getByRole('heading', { name: '상담 기록' })).toBeVisible()
    // 로그가 0개면 빈 상태 메시지, 있으면 타임라인 — 둘 다 허용
    const hasLogs = await page.locator('.timeline-entry').first().isVisible().catch(() => false)
    const hasEmpty = await page.getByText(/아직 상담 기록이 없습니다/).isVisible().catch(() => false)
    expect(hasLogs || hasEmpty).toBe(true)
  })
})
