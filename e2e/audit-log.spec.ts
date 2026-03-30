/**
 * e2e/audit-log.spec.ts
 *
 * 감사 로그 E2E 테스트
 *
 * 시나리오:
 * 1. GET /api/audit-logs → 페이지네이션 응답 구조 검증
 * 2. 조교 생성 후 감사 로그에 CONSULTANT_CREATED 레코드 생성 확인
 * 3. 고객 상태 변경 후 감사 로그에 CUSTOMER_STATUS_CHANGED 레코드 생성 확인
 * 4. 인증 없이 GET /api/audit-logs → 401
 * 5. /dashboard/audit 페이지 → 테이블 렌더링 확인
 */

import { test, expect } from '@playwright/test'

function uniqueEmail(prefix = 'audit-test') {
  return `${prefix}-${Date.now()}@test.local`
}

test.describe('감사 로그', () => {
  // ── 1. GET /api/audit-logs 구조 검증 ──────────────────────────────────────
  test('GET /api/audit-logs → total·page·limit·logs 반환', async ({ request }) => {
    const res = await request.get('/api/audit-logs')
    expect(res.status()).toBe(200)

    const body = await res.json()
    expect(typeof body.total).toBe('number')
    expect(typeof body.page).toBe('number')
    expect(typeof body.limit).toBe('number')
    expect(Array.isArray(body.logs)).toBe(true)
  })

  // ── 2. 조교 생성 → CONSULTANT_CREATED 감사 로그 확인 ─────────────────────
  test('조교 생성 후 CONSULTANT_CREATED 감사 로그 생성', async ({ request }) => {
    const email = uniqueEmail('audit-create')

    // 감사 로그 기준 카운트 기록
    const before = await request.get('/api/audit-logs')
    const { total: totalBefore } = await before.json()

    // 조교 생성
    const createRes = await request.post('/api/consultants', {
      data: { name: '감사테스트조교', email, phone: '010-9999-0000', password: 'Test1234!' },
    })
    expect(createRes.status()).toBe(201)

    // 감사 로그 증가 확인
    const after = await request.get('/api/audit-logs')
    const { total: totalAfter, logs } = await after.json()
    expect(totalAfter).toBeGreaterThan(totalBefore)

    // 최신 로그가 CONSULTANT_CREATED 인지 확인
    const latestLog = logs[0]
    expect(latestLog.action).toBe('CONSULTANT_CREATED')
    expect(latestLog.targetType).toBe('consultant')
    expect(latestLog.meta?.email).toBe(email.toLowerCase())
  })

  // ── 3. 고객 상태 변경 → CUSTOMER_STATUS_CHANGED 감사 로그 확인 ────────────
  test('고객 상태 변경 후 CUSTOMER_STATUS_CHANGED 감사 로그 생성', async ({ request }) => {
    // 고객 목록에서 첫 번째 고객 가져오기
    const customersRes = await request.get('/api/customers?limit=1')
    const customersBody = await customersRes.json()
    if (!customersBody.customers?.length) {
      test.skip(true, '테스트용 고객 없음')
      return
    }
    const customer = customersBody.customers[0]
    const newStatus = customer.status === 'PENDING' ? 'ACTIVE' : 'PENDING'

    // 감사 로그 기준 카운트
    const before = await request.get('/api/audit-logs')
    const { total: totalBefore } = await before.json()

    // 상태 변경
    const patchRes = await request.patch(`/api/customers/${customer.id}`, {
      data: { status: newStatus },
    })
    expect(patchRes.status()).toBe(200)

    // 감사 로그 증가 + 액션 확인
    const after = await request.get('/api/audit-logs')
    const { total: totalAfter, logs } = await after.json()
    expect(totalAfter).toBeGreaterThan(totalBefore)

    const latestLog = logs[0]
    expect(latestLog.action).toBe('CUSTOMER_STATUS_CHANGED')
    expect(latestLog.targetId).toBe(customer.id)
    expect(latestLog.meta?.newStatus).toBe(newStatus)
  })

  // ── 4. 인증 없이 접근 → 401 ──────────────────────────────────────────────
  test('인증 없이 GET /api/audit-logs → 401', async ({}) => {
    // Node.js fetch로 직접 호출 — 브라우저 쿠키 없이 순수 HTTP
    const res = await fetch('http://localhost:3000/api/audit-logs', {
      headers: { Accept: 'application/json' },
    })
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toMatch(/unauthorized/i)
  })

  // ── 5. CUSTOMER_UPDATED 감사로그 meta.changes 구조 검증 ───────────────
  test('고객 PATCH 후 CUSTOMER_UPDATED 감사로그의 meta.changes 구조 검증', async ({ request }) => {
    // 고객 목록에서 첫 번째 고객 가져오기
    const customersRes = await request.get('/api/customers?limit=1')
    const customersBody = await customersRes.json()
    const customers = customersBody.data ?? customersBody.customers ?? customersBody
    if (!Array.isArray(customers) || customers.length === 0) {
      test.skip(true, '테스트용 고객 없음')
      return
    }
    const customer = customers[0]

    // 필드 수정
    const patchRes = await request.patch(`/api/customers/${customer.id}`, {
      data: { callStatus: '재통화', seminarPaid: true },
    })
    expect(patchRes.status()).toBe(200)

    // 감사로그 조회
    const auditRes = await request.get('/api/audit-logs?limit=10')
    const { logs } = await auditRes.json()
    const log = logs.find(
      (l: any) => l.targetId === customer.id && l.action === 'CUSTOMER_UPDATED',
    )
    expect(log).toBeDefined()

    // meta.changes 구조 확인: { field: { from, to } }
    expect(log.meta).toHaveProperty('changes')
    expect(log.meta).toHaveProperty('customerName')
    // changes 내 각 필드에 from/to가 있어야 함
    for (const [, change] of Object.entries(log.meta.changes) as [string, any][]) {
      expect(change).toHaveProperty('from')
      expect(change).toHaveProperty('to')
    }
  })

  // ── 6. 대시보드 감사 로그 페이지 렌더링 확인 ─────────────────────────────
  test('/dashboard/audit 페이지 테이블 렌더링', async ({ page }) => {
    await page.goto('/dashboard/audit')
    await page.waitForLoadState('networkidle')

    // 테이블 헤더 또는 "감사 로그" 제목이 보이는지 확인
    await expect(page.getByRole('heading', { name: /감사 로그|Audit Log/i })).toBeVisible({
      timeout: 10_000,
    })

    // 테이블이 존재하는지 확인 (로그가 있다면)
    const table = page.locator('table')
    await expect(table).toBeVisible({ timeout: 10_000 })
  })
})
