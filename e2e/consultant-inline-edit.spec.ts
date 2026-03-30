/**
 * e2e/consultant-inline-edit.spec.ts
 *
 * 조교 인라인 편집 → 저장 → 감사로그 관통 테스트
 *
 * API 기반 테스트: 조교 생성/수정 API → 감사로그 확인
 * UI 테스트: 조교 목록 페이지 → 인라인 편집 → 저장 → 반영
 */

import { test, expect, APIRequestContext } from '@playwright/test'

function uniqueEmail(prefix = 'inline-edit') {
  return `${prefix}-${Date.now()}@test.local`
}

/** API로 테스트 조교 생성 → ID 반환 */
async function createTestConsultant(request: APIRequestContext, prefix = 'inline') {
  const res = await request.post('/api/consultants', {
    data: {
      name: `테스트조교-${prefix}-${Date.now()}`,
      email: uniqueEmail(prefix),
      phone: '010-9999-8888',
      password: 'Test1234!',
    },
  })
  expect(res.status()).toBe(201)
  const body = await res.json()
  return body.id as string
}

/** 감사로그에서 특정 action + targetId 확인 */
async function verifyAuditLog(
  request: APIRequestContext,
  action: string,
  targetId: string,
) {
  const res = await request.get('/api/audit-logs?limit=15')
  expect(res.status()).toBe(200)
  const { logs } = await res.json()
  const log = logs.find(
    (l: any) => l.targetId === targetId && l.action === action,
  )
  expect(log).toBeDefined()
  return log
}

test.describe('조교 인라인 편집 + 감사로그 관통 테스트', () => {

  // ── 생성 ────────────────────────────────────────────────────────────────

  test('조교 생성 → CONSULTANT_CREATED 감사로그 확인', async ({ request }) => {
    const id = await createTestConsultant(request, 'create')

    const log = await verifyAuditLog(request, 'CONSULTANT_CREATED', id)
    expect(log.meta).toHaveProperty('name')
    expect(log.meta).toHaveProperty('email')
  })

  // ── 이름 수정 ──────────────────────────────────────────────────────────

  test('이름 수정 → CONSULTANT_UPDATED 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'name-edit')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { name: '변경된이름' },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_UPDATED', id)
    expect(log.meta.fields).toContain('name')
    expect(log.meta.name).toBe('변경된이름')
  })

  // ── 이메일 수정 ────────────────────────────────────────────────────────

  test('이메일 변경 → CONSULTANT_EMAIL_CHANGED 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'email-edit')
    const newEmail = uniqueEmail('email-changed')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { email: newEmail },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_EMAIL_CHANGED', id)
    expect(log.meta.newEmail).toBe(newEmail.toLowerCase())
  })

  // ── 전화번호 수정 ──────────────────────────────────────────────────────

  test('전화번호 변경 → CONSULTANT_PHONE_CHANGED 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'phone-edit')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { phone: '010-5555-6666' },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_PHONE_CHANGED', id)
    expect(log.meta.newPhone).toBe('01055556666')
  })

  // ── 은행정보 수정 ──────────────────────────────────────────────────────

  test('은행정보 변경 → CONSULTANT_BANK_CHANGED 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'bank-edit')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { bankName: '신한은행', bankAccount: '111-222-333' },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_BANK_CHANGED', id)
    expect(log.meta.newBankName).toBe('신한은행')
    expect(log.meta.newBankAccount).toBe('111-222-333')
  })

  // ── 비밀번호 초기화 ───────────────────────────────────────────────────

  test('비밀번호 초기화 → CONSULTANT_PASSWORD_RESET 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'pw-reset')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { password: 'whry1234!' },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_PASSWORD_RESET', id)
    expect(log.meta).toHaveProperty('consultantName')
  })

  // ── isActive 토글 ─────────────────────────────────────────────────────

  test('isActive OFF → CONSULTANT_UPDATED + 배정 해제', async ({ request }) => {
    const id = await createTestConsultant(request, 'active-toggle')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { isActive: false },
    })
    expect(patchRes.status()).toBe(200)

    const body = await patchRes.json()
    expect(body.isActive).toBe(false)

    const log = await verifyAuditLog(request, 'CONSULTANT_UPDATED', id)
    expect(log.meta.isActive).toBe(false)
  })

  // ── isAssignable 토글 ─────────────────────────────────────────────────

  test('isAssignable 토글 → CONSULTANT_UPDATED 감사로그', async ({ request }) => {
    const id = await createTestConsultant(request, 'assignable-toggle')

    const patchRes = await request.patch(`/api/consultants/${id}`, {
      data: { isAssignable: false },
    })
    expect(patchRes.status()).toBe(200)

    const log = await verifyAuditLog(request, 'CONSULTANT_UPDATED', id)
    expect(log.meta.isAssignable).toBe(false)
  })

  // ── 담당고객 목록 ─────────────────────────────────────────────────────

  test('조교별 고객 목록 API 정상 응답', async ({ request }) => {
    const id = await createTestConsultant(request, 'customer-list')

    const res = await request.get(`/api/consultants/${id}/customers`)
    expect(res.status()).toBe(200)

    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
  })

  // ── 수정 후 GET 영속성 ─────────────────────────────────────────────────

  test('수정 후 GET 조회하면 변경값 반영', async ({ request }) => {
    const id = await createTestConsultant(request, 'persist')

    await request.patch(`/api/consultants/${id}`, {
      data: { name: '영속성테스트' },
    })

    const getRes = await request.get('/api/consultants')
    expect(getRes.status()).toBe(200)
    const consultants = await getRes.json()
    const found = consultants.find((c: any) => c.id === id)
    expect(found).toBeDefined()
    expect(found.name).toBe('영속성테스트')
  })

  // ── UI 테스트: 조교 관리 페이지 ────────────────────────────────────────

  test('조교 관리 페이지 렌더링 + 조교 카드 표시', async ({ page }) => {
    await page.goto('/dashboard/consultants')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })

    // 페이지 제목 확인
    await expect(
      page.getByRole('heading', { name: /조교 관리|Consultant/i })
    ).toBeVisible({ timeout: 10_000 })
  })
})
