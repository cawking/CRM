/**
 * e2e/cross-login.spec.ts
 *
 * 관리자/조교 교차 로그인 테스트
 *
 * 시나리오:
 * 1. 관리자 로그인 → 조교 생성 (API)
 * 2. 조교 로그인 → 본인 고객만 접근 가능, 관리자 메뉴 접근 불가
 * 3. 관리자 로그인 → 감사로그에 조교 활동 기록 확인
 * 4. 복합 변경 → 동시 필드 변경 후 저장·로그 검증
 */

import { test, expect } from '@playwright/test'
import { loginAs, ADMIN_CREDENTIALS } from './helpers/auth'

const CONSULTANT_EMAIL = `cross-test-${Date.now()}@e2e.local`
const CONSULTANT_PASSWORD = 'CrossTest1234!'
const CONSULTANT_NAME = `교차테스트조교_${Date.now()}`

test.describe.serial('관리자/조교 교차 로그인', () => {
  let consultantId: string

  test('1. 관리자 로그인 → 조교 생성', async ({ page, request }) => {
    await loginAs(page, ADMIN_CREDENTIALS)

    // API로 조교 생성
    const res = await request.post('/api/consultants', {
      data: {
        name: CONSULTANT_NAME,
        email: CONSULTANT_EMAIL,
        password: CONSULTANT_PASSWORD,
        phone: '010-9999-0000',
      },
    })
    expect(res.status()).toBe(201)
    const body = await res.json()
    consultantId = body.id
    expect(body.name).toBe(CONSULTANT_NAME)

    // 관리자 페이지에서 조교 관리 메뉴 접근 가능
    await page.goto('/dashboard/consultants')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })
    await expect(page.getByText(CONSULTANT_NAME)).toBeVisible({ timeout: 5_000 })
  })

  test('2. 조교 로그인 → 고객 관리 접근 가능', async ({ page }) => {
    // 조교로 로그인
    await page.context().clearCookies()
    await loginAs(page, { email: CONSULTANT_EMAIL, password: CONSULTANT_PASSWORD })

    // 고객 관리 페이지 접근 가능
    await page.goto('/dashboard/customers')
    await expect(page).toHaveURL(/\/dashboard\/customers/, { timeout: 8_000 })
    await expect(page.getByRole('heading', { name: '고객 관리' })).toBeVisible({ timeout: 5_000 })
  })

  test('3. 조교 로그인 → 조교 관리 메뉴 접근 불가', async ({ page }) => {
    await page.context().clearCookies()
    await loginAs(page, { email: CONSULTANT_EMAIL, password: CONSULTANT_PASSWORD })

    // 조교 관리 페이지 접근 시도 → 403 또는 리다이렉트
    const res = await page.request.get('/api/consultants')
    expect([401, 403]).toContain(res.status())
  })

  test('4. 조교 로그인 → 감사 로그 접근 불가', async ({ page }) => {
    await page.context().clearCookies()
    await loginAs(page, { email: CONSULTANT_EMAIL, password: CONSULTANT_PASSWORD })

    const res = await page.request.get('/api/audit-logs')
    // 조교에게는 접근 차단 (401/403/404 중 하나)
    expect(res.ok()).toBe(false)
  })

  test('5. 관리자 로그인 → 고객 복합 변경 후 감사로그 확인', async ({ page, request }) => {
    await loginAs(page, ADMIN_CREDENTIALS)

    // 고객 생성
    const createRes = await request.post('/api/customers', {
      data: { name: `복합변경테스트_${Date.now()}` },
    })
    expect(createRes.status()).toBe(201)
    const customer = await createRes.json()

    // 복합 필드 동시 변경 (여러 필드를 한 번에 PATCH)
    const patchRes = await request.patch(`/api/customers/${customer.id}`, {
      data: {
        phone: '010-1111-2222',
        status: 'ACTIVE',
        callStatus: 'CONTACTED',
        seminarPaid: true,
        consultMemo: '복합 변경 테스트 메모',
      },
    })
    expect(patchRes.status()).toBe(200)

    // 감사 로그에서 복합 변경 기록 확인
    const auditRes = await request.get('/api/audit-logs')
    expect(auditRes.status()).toBe(200)
    const auditData = await auditRes.json()
    const logs = auditData.logs ?? auditData

    const updateLog = logs.find(
      (l: any) => l.targetId === customer.id && l.action === 'CUSTOMER_UPDATED'
    )
    expect(updateLog).toBeDefined()
    expect(updateLog.meta.changes).toBeDefined()

    // 변경된 필드들이 모두 기록되었는지 확인
    const changedFields = Object.keys(updateLog.meta.changes)
    expect(changedFields).toContain('phone')
    expect(changedFields).toContain('status')
    expect(changedFields).toContain('callStatus')
    expect(changedFields).toContain('seminarPaid')
    expect(changedFields).toContain('consultMemo')
  })

  test('6. 브라우저에서 감사로그 한글 표시 확인', async ({ page }) => {
    await loginAs(page, ADMIN_CREDENTIALS)
    await page.goto('/dashboard/audit')
    await expect(page).toHaveURL(/\/dashboard\/audit/, { timeout: 8_000 })

    // 감사로그 테이블이 렌더링되는지 확인
    await expect(page.locator('table')).toBeVisible({ timeout: 5_000 })

    // 영어 액션 이름이 표시되지 않아야 함 (한글로 변환됨)
    const tableText = await page.locator('table').textContent()
    expect(tableText).not.toMatch(/CUSTOMER_CREATED(?![_A-Z])/)
    expect(tableText).not.toMatch(/CUSTOMER_UPDATED(?![_A-Z])/)
    expect(tableText).not.toMatch(/CONSULTANT_CREATED(?![_A-Z])/)

    // 한글 액션 라벨이 존재해야 함
    const hasKoreanLabels = /고객 등록|고객 수정|조교 생성|상태 변경/.test(tableText ?? '')
    expect(hasKoreanLabels).toBe(true)
  })

  test('7. 관리자 → 조교 비활성화 (정리)', async ({ request }) => {
    if (!consultantId) return
    const res = await request.patch(`/api/consultants/${consultantId}`, {
      data: { isActive: false },
    })
    expect(res.status()).toBe(200)
  })
})
