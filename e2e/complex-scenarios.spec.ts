/**
 * e2e/complex-scenarios.spec.ts
 *
 * 복합 시나리오 테스트
 *
 * 1. 여러 필드 동시 수정 → 감사로그에 모든 변경 포함
 * 2. 고객 등록 → 수정 → 감사로그 체인 (CREATED + UPDATED)
 * 3. 상담 메모 + 필드 동시 변경
 * 4. 고객 상태 변경 → CUSTOMER_STATUS_CHANGED + CUSTOMER_UPDATED 동시 발생
 * 5. 데이터 영속성 전체 플로우
 */

import { test, expect, APIRequestContext } from '@playwright/test'

// ─── 헬퍼 함수 ──────────────────────────────────────────────────────────────

async function createTestCustomer(request: APIRequestContext, nameSuffix: string) {
  const res = await request.post('/api/customers', {
    data: {
      name: `복합테스트-${nameSuffix}-${Date.now()}`,
      phone: '010-1111-2222',
    },
  })
  expect(res.status()).toBe(201)
  return (await res.json()).id as string
}

async function getAuditLogs(request: APIRequestContext, limit = 20) {
  const res = await request.get(`/api/audit-logs?limit=${limit}`)
  expect(res.status()).toBe(200)
  return (await res.json()).logs as any[]
}

// ─── 테스트 ──────────────────────────────────────────────────────────────────

test.describe('복합 시나리오', () => {

  // ── 1. 다중 필드 동시 수정 ─────────────────────────────────────────────

  test.describe('다중 필드 동시 수정', () => {
    test('탭1 필드 3개 동시 수정 → 감사로그에 모든 변경 포함', async ({ request }) => {
      const customerId = await createTestCustomer(request, '탭1-복합')

      const patchRes = await request.patch(`/api/customers/${customerId}`, {
        data: {
          callStatus: '부재',
          seminarPaid: true,
          seminarSmsSent: true,
        },
      })
      expect(patchRes.status()).toBe(200)

      const logs = await getAuditLogs(request, 5)
      const log = logs.find(
        (l: any) => l.targetId === customerId && l.action === 'CUSTOMER_UPDATED',
      )
      expect(log).toBeDefined()
      expect(log.meta.changes).toHaveProperty('callStatus')
      expect(log.meta.changes).toHaveProperty('seminarPaid')
      expect(log.meta.changes).toHaveProperty('seminarSmsSent')
    })

    test('탭2 필드 5개 동시 수정 → 감사로그에 전부 포함', async ({ request }) => {
      const customerId = await createTestCustomer(request, '탭2-복합')

      const patchRes = await request.patch(`/api/customers/${customerId}`, {
        data: {
          exchangeEmail: 'multi@test.com',
          discordNickname: 'multi_user',
          cafeNickname: '복합카페닉',
          linkcellId: 'LC-MULTI',
          exchangeJoined: '완료',
        },
      })
      expect(patchRes.status()).toBe(200)

      const logs = await getAuditLogs(request, 5)
      const log = logs.find(
        (l: any) => l.targetId === customerId && l.action === 'CUSTOMER_UPDATED',
      )
      expect(log).toBeDefined()
      expect(Object.keys(log.meta.changes).length).toBeGreaterThanOrEqual(5)
    })

    test('탭3 필드 3개 동시 수정 → 감사로그 확인', async ({ request }) => {
      const customerId = await createTestCustomer(request, '탭3-복합')

      const patchRes = await request.patch(`/api/customers/${customerId}`, {
        data: {
          tradingItem: '국내주식',
          investmentStyle: '공격투자형',
          age: 28,
        },
      })
      expect(patchRes.status()).toBe(200)

      const logs = await getAuditLogs(request, 5)
      const log = logs.find(
        (l: any) => l.targetId === customerId && l.action === 'CUSTOMER_UPDATED',
      )
      expect(log).toBeDefined()
      expect(log.meta.changes).toHaveProperty('tradingItem')
      expect(log.meta.changes).toHaveProperty('investmentStyle')
      expect(log.meta.changes).toHaveProperty('age')
    })
  })

  // ── 2. 전체 관통 플로우 ───────────────────────────────────────────────

  test.describe('전체 관통 플로우', () => {
    test('고객 등록 → 수정 → 감사로그에 CREATED + UPDATED 체인', async ({ request }) => {
      // 1단계: 고객 생성
      const customerId = await createTestCustomer(request, '체인')

      // CREATED 감사로그 확인
      let logs = await getAuditLogs(request, 5)
      const createLog = logs.find(
        (l: any) => l.targetId === customerId && l.action === 'CUSTOMER_CREATED',
      )
      expect(createLog).toBeDefined()

      // 2단계: 필드 수정
      await request.patch(`/api/customers/${customerId}`, {
        data: { callStatus: '성공(3분 이상)', age: 33 },
      })

      // UPDATED 감사로그 확인
      logs = await getAuditLogs(request, 10)
      const updateLog = logs.find(
        (l: any) => l.targetId === customerId && l.action === 'CUSTOMER_UPDATED',
      )
      expect(updateLog).toBeDefined()

      // 두 로그 모두 존재 확인
      const allLogs = logs.filter((l: any) => l.targetId === customerId)
      const actions = allLogs.map((l: any) => l.action)
      expect(actions).toContain('CUSTOMER_CREATED')
      expect(actions).toContain('CUSTOMER_UPDATED')
    })

    test('상담 메모 + 필드 동시 변경 → 2개 감사로그', async ({ request }) => {
      const customerId = await createTestCustomer(request, '메모+필드')

      // 상담 메모 추가
      const logRes = await request.post(`/api/customers/${customerId}/logs`, {
        data: { content: `복합 테스트 메모 ${Date.now()}` },
      })
      expect(logRes.status()).toBe(201)

      // 필드 수정
      const patchRes = await request.patch(`/api/customers/${customerId}`, {
        data: { callStatus: '재통화' },
      })
      expect(patchRes.status()).toBe(200)

      // 감사로그에 두 액션 모두 존재
      const logs = await getAuditLogs(request, 10)
      const targetLogs = logs.filter((l: any) => l.targetId === customerId)
      const actions = targetLogs.map((l: any) => l.action)

      expect(actions).toContain('CONSULTATION_LOG_ADDED')
      expect(actions).toContain('CUSTOMER_UPDATED')
    })

    test('상태 변경 시 CUSTOMER_STATUS_CHANGED + CUSTOMER_UPDATED 동시 발생', async ({ request }) => {
      const customerId = await createTestCustomer(request, '상태변경')

      // 상태 변경 (PENDING → ACTIVE)
      const patchRes = await request.patch(`/api/customers/${customerId}`, {
        data: { status: 'ACTIVE' },
      })
      expect(patchRes.status()).toBe(200)

      const logs = await getAuditLogs(request, 10)
      const targetLogs = logs.filter((l: any) => l.targetId === customerId)
      const actions = targetLogs.map((l: any) => l.action)

      expect(actions).toContain('CUSTOMER_STATUS_CHANGED')
      expect(actions).toContain('CUSTOMER_UPDATED')

      // STATUS_CHANGED 로그의 meta 확인
      const statusLog = targetLogs.find(
        (l: any) => l.action === 'CUSTOMER_STATUS_CHANGED',
      )
      expect(statusLog.meta.oldStatus).toBe('PENDING')
      expect(statusLog.meta.newStatus).toBe('ACTIVE')
    })
  })

  // ── 3. 전체 데이터 영속성 ─────────────────────────────────────────────

  test.describe('전체 데이터 영속성', () => {
    test('다수 필드 수정 후 GET 확인 → 모두 반영', async ({ request }) => {
      const customerId = await createTestCustomer(request, '영속성')

      await request.patch(`/api/customers/${customerId}`, {
        data: {
          callStatus: '거절',
          seminarPaid: true,
          age: 45,
          tradingItem: 'ETF/외환',
          discordNickname: 'persist_test',
          note: '영속성 전체 테스트',
          consultAvailDate: '평일',
          consultAvailTime: '10~12시',
        },
      })

      const getRes = await request.get(`/api/customers/${customerId}`)
      expect(getRes.status()).toBe(200)
      const customer = await getRes.json()

      expect(customer.callStatus).toBe('거절')
      expect(customer.seminarPaid).toBe(true)
      expect(customer.age).toBe(45)
      expect(customer.tradingItem).toBe('ETF/외환')
      expect(customer.discordNickname).toBe('persist_test')
      expect(customer.note).toBe('영속성 전체 테스트')
      expect(customer.consultAvailDate).toBe('평일')
      expect(customer.consultAvailTime).toBe('10~12시')
    })

    test('조교 수정 후 GET 확인 → 반영', async ({ request }) => {
      const createRes = await request.post('/api/consultants', {
        data: {
          name: `영속조교-${Date.now()}`,
          email: `persist-${Date.now()}@test.local`,
          phone: '010-7777-8888',
          password: 'Test1234!',
        },
      })
      expect(createRes.status()).toBe(201)
      const consultant = await createRes.json()

      await request.patch(`/api/consultants/${consultant.id}`, {
        data: {
          bankName: '하나은행',
          bankAccount: '555-666-777',
        },
      })

      const getRes = await request.get('/api/consultants')
      const consultants = await getRes.json()
      const found = consultants.find((c: any) => c.id === consultant.id)

      expect(found.bankName).toBe('하나은행')
      expect(found.bankAccount).toBe('555-666-777')
    })
  })

  // ── 4. UI 기반 관통 ──────────────────────────────────────────────────

  test.describe('UI 기반 관통', () => {
    test('고객 목록 페이지 → 테이블 렌더링', async ({ page }) => {
      await page.goto('/dashboard/customers')
      await expect(page).toHaveURL(/\/dashboard\/customers/, { timeout: 8_000 })

      // 고객 관리 제목 확인
      await expect(page.getByRole('heading', { name: '고객 관리' })).toBeVisible({ timeout: 10_000 })
    })

    test('감사로그 페이지 → 최신 로그가 테이블에 표시', async ({ page, request }) => {
      // 감사로그 생성 (고객 수정)
      const customerId = await createTestCustomer(request, 'UI감사')
      await request.patch(`/api/customers/${customerId}`, {
        data: { callStatus: '부재' },
      })

      await page.goto('/dashboard/audit')
      await page.waitForLoadState('networkidle')

      // 테이블이 보이는지 확인
      const table = page.locator('table')
      await expect(table).toBeVisible({ timeout: 10_000 })

      // 한글화된 감사로그 유형이 테이블에 표시되는지 확인
      await expect(page.locator('table').getByText('고객 정보 수정').first()).toBeVisible({
        timeout: 10_000,
      })
    })
  })
})
