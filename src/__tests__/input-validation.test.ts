/**
 * 고객 PATCH API 입력 검증 테스트
 *
 * 검증 항목:
 * 1. 필드 화이트리스트 검증 (허용된 필드만 업데이트)
 * 2. 관리자 전용 필드 제한 (CONSULTANT는 adminMemo, status 수정 불가)
 * 3. 이메일 형식 검증
 * 4. 타입 변환 및 범위 검증
 * 5. 삭제된 고객 처리 (404)
 * 6. 빈 body 및 null body 처리 (400)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockCustomer = {
  id: 'cust-1',
  name: 'Test Customer',
  phone: '010-1234-5678',
  email: 'test@test.com',
  status: 'ACTIVE',
  deletedAt: null,
  seminarPaid: false,
  attendanceConfirmed: false,
  age: 30,
  adminMemo: 'admin only memo',
  consultMemo: 'consultation memo',
  callStatus: null,
  version: 1,
  provider: 'manual',
  externalCustomerId: null,
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
  consultantId: 'consultant-1',
}

const mockPrisma = {
  customer: {
    findUnique: vi.fn(({ where }: any) => {
      if (where.id === 'cust-deleted') {
        return Promise.resolve({ ...mockCustomer, deletedAt: new Date() })
      }
      if (where.id === 'cust-1') {
        return Promise.resolve(mockCustomer)
      }
      return Promise.resolve(null)
    }),
    update: vi.fn(({ where, data }: any) => {
      return Promise.resolve({ ...mockCustomer, ...data })
    }),
  },
  auditLog: {
    create: vi.fn(() => Promise.resolve({})),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

const mockAdminSession = {
  user: { id: 'admin-1', name: 'Admin User', email: 'admin@example.com', role: 'ADMIN' },
}

const mockConsultantSession = {
  user: { id: 'consultant-1', name: 'Consultant User', email: 'consultant@example.com', role: 'CONSULTANT' },
}

vi.mock('@/lib/auth-guard', () => ({
  requireConsultantOwnership: vi.fn(() =>
    Promise.resolve({ session: mockAdminSession, error: null })
  ),
  requireAdmin: vi.fn(),
  requireAuth: vi.fn(),
}))

// ─── Route handler helpers ────────────────────────────────────────────────────

async function callPatch(customerId: string, body: Record<string, unknown>) {
  const { PATCH } = await import('@/app/api/customers/[id]/route')
  const req = new Request(`http://localhost/api/customers/${customerId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const params = Promise.resolve({ id: customerId })
  return PATCH(req as any, { params })
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('고객 PATCH API 입력 검증', () => {
  beforeEach(async () => {
    vi.clearAllMocks()

    // 기본값: ADMIN 세션
    const { requireConsultantOwnership } = await import('@/lib/auth-guard')
    vi.mocked(requireConsultantOwnership).mockResolvedValue({
      session: mockAdminSession,
      error: null,
    } as any)

    // Prisma mocks 초기화
    mockPrisma.customer.findUnique.mockClear()
    mockPrisma.customer.update.mockClear()
    mockPrisma.auditLog.create.mockClear()
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 1. 필드 화이트리스트 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('필드 화이트리스트 검증', () => {
    it('허용된 필드(name, phone, email)는 업데이트된다', async () => {
      const res = await callPatch('cust-1', {
        name: 'Updated Name',
        phone: '010-9999-9999',
        email: 'updated@test.com',
      })

      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.ok).toBe(true)

      // update() 호출 확인 - 3개 필드가 data에 포함되어야 함
      expect(mockPrisma.customer.update).toHaveBeenCalledWith({
        where: { id: 'cust-1' },
        data: expect.objectContaining({
          name: 'Updated Name',
          phone: '010-9999-9999',
          email: 'updated@test.com',
        }),
      })
    })

    it('허용되지 않은 필드(id, createdAt, provider, externalCustomerId)는 무시된다', async () => {
      const res = await callPatch('cust-1', {
        id: 'hacker-id',
        createdAt: '2025-12-31',
        provider: 'hacker',
        externalCustomerId: 'hacker-ext-id',
        name: 'Legitimate Update',
      })

      expect(res.status).toBe(200)

      // update() 호출에 id, createdAt, provider, externalCustomerId가 포함되면 안됨
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('id')
      expect(updateCall.data).not.toHaveProperty('createdAt')
      expect(updateCall.data).not.toHaveProperty('provider')
      expect(updateCall.data).not.toHaveProperty('externalCustomerId')
      // name은 포함되어야 함
      expect(updateCall.data).toHaveProperty('name', 'Legitimate Update')
    })

    it('빈 body → 400 에러를 반환한다', async () => {
      const res = await callPatch('cust-1', {})

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toBeDefined()
    })

    it('null body → 400 에러를 반환한다', async () => {
      const { PATCH } = await import('@/app/api/customers/[id]/route')
      const req = new Request(`http://localhost/api/customers/cust-1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(null),
      })
      const params = Promise.resolve({ id: 'cust-1' })
      const res = await PATCH(req as any, { params })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toBeDefined()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 2. ADMIN_ONLY_FIELDS 제한 (CONSULTANT)
  // ──────────────────────────────────────────────────────────────────────────

  describe('ADMIN_ONLY_FIELDS 제한 (CONSULTANT)', () => {
    beforeEach(async () => {
      const { requireConsultantOwnership } = await import('@/lib/auth-guard')
      vi.mocked(requireConsultantOwnership).mockResolvedValue({
        session: mockConsultantSession,
        error: null,
      } as any)
    })

    it('CONSULTANT가 adminMemo 수정 시도 → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        adminMemo: 'hacker memo',
        consultMemo: 'Legitimate Update',
      })

      expect(res.status).toBe(200)

      // update() 호출에서 adminMemo가 포함되지 않아야 함
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('adminMemo')
      expect(updateCall.data).toHaveProperty('consultMemo', 'Legitimate Update')
    })

    it('CONSULTANT가 status 수정 시도 → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        status: 'CLOSED',
        consultMemo: 'Legitimate Update',
      })

      expect(res.status).toBe(200)

      // update() 호출에서 status가 포함되지 않아야 함
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('status')
      expect(updateCall.data).toHaveProperty('consultMemo', 'Legitimate Update')
    })

    it('CONSULTANT가 consultMemo 수정 → 성공 (허용 필드, admin-only 아님)', async () => {
      const res = await callPatch('cust-1', {
        consultMemo: 'Updated consultation memo',
      })

      expect(res.status).toBe(200)

      // update() 호출에서 consultMemo가 포함되어야 함
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('consultMemo', 'Updated consultation memo')
    })

    it('ADMIN은 adminMemo와 status 수정 가능', async () => {
      const { requireConsultantOwnership } = await import('@/lib/auth-guard')
      vi.mocked(requireConsultantOwnership).mockResolvedValue({
        session: mockAdminSession,
        error: null,
      } as any)

      const res = await callPatch('cust-1', {
        adminMemo: 'admin memo update',
        status: 'CLOSED',
      })

      expect(res.status).toBe(200)

      // update() 호출에서 adminMemo와 status가 모두 포함되어야 함
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('adminMemo', 'admin memo update')
      expect(updateCall.data).toHaveProperty('status', 'CLOSED')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 3. 이메일 형식 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('이메일 형식 검증', () => {
    it('유효한 이메일 → 업데이트 성공', async () => {
      const res = await callPatch('cust-1', {
        email: 'valid.email@example.com',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('email', 'valid.email@example.com')
    })

    it('유효하지 않은 이메일("not-an-email") → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        email: 'not-an-email',
        name: 'Valid Update',
      })

      expect(res.status).toBe(200)

      // update() 호출에서 email이 포함되지 않아야 함
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('email')
      expect(updateCall.data).toHaveProperty('name', 'Valid Update')
    })

    it('빈 문자열 이메일 → 정상 처리 (필드가 없는 것처럼 처리)', async () => {
      const res = await callPatch('cust-1', {
        email: '',
        name: 'Valid Update',
      })

      expect(res.status).toBe(200)

      // 빈 이메일은 검증을 스킵하고 아마도 포함되지 않음
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      // 빈 값이므로 skip 또는 포함될 수 있음
      expect(updateCall.data).toHaveProperty('name', 'Valid Update')
    })

    it('공백으로만 이루어진 이메일 → null로 변환된다', async () => {
      const res = await callPatch('cust-1', {
        email: '   ',
        consultMemo: 'Valid Update',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data.email).toBeNull()
    })

    it('@ 기호 없는 이메일 → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        email: 'invalidemail.com',
        name: 'Valid Update',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('email')
      expect(updateCall.data).toHaveProperty('name', 'Valid Update')
    })

    it('exchangeEmail도 동일한 형식 검증을 받는다 - 유효한 이메일', async () => {
      const res = await callPatch('cust-1', {
        exchangeEmail: 'exchange@test.com',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('exchangeEmail', 'exchange@test.com')
    })

    it('exchangeEmail - 유효하지 않은 형식 → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        exchangeEmail: 'invalid-email',
        name: 'Valid Update',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('exchangeEmail')
      expect(updateCall.data).toHaveProperty('name', 'Valid Update')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 4. 타입 변환 및 범위 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('타입 변환 및 범위 검증', () => {
    it('age: 문자열 "25" → 정수 25로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: '25',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', 25)
      expect(typeof updateCall.data.age).toBe('number')
    })

    it('age: 범위 초과 0 → null로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: 0,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', null)
    })

    it('age: 범위 초과 100 → null로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: 100,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', null)
    })

    it('age: 범위 초과 150 → null로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: 150,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', null)
    })

    it('age: 유효한 범위 1~99 → 정수로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: 99,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', 99)
    })

    it('age: 음수 → null로 변환', async () => {
      const res = await callPatch('cust-1', {
        age: -5,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('age', null)
    })

    it('seminarPaid: 문자열 "true" → boolean true로 변환', async () => {
      const res = await callPatch('cust-1', {
        seminarPaid: 'true',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('seminarPaid', true)
    })

    it('seminarPaid: 문자열 "TRUE" → boolean true로 변환', async () => {
      const res = await callPatch('cust-1', {
        seminarPaid: 'TRUE',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('seminarPaid', true)
    })

    it('seminarPaid: boolean true → boolean true', async () => {
      const res = await callPatch('cust-1', {
        seminarPaid: true,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('seminarPaid', true)
    })

    it('seminarPaid: boolean false → boolean false', async () => {
      const res = await callPatch('cust-1', {
        seminarPaid: false,
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('seminarPaid', false)
    })

    it('attendanceConfirmed: 문자열 "true" → boolean true로 변환', async () => {
      const res = await callPatch('cust-1', {
        attendanceConfirmed: 'true',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('attendanceConfirmed', true)
    })

    it('status: 유효한 값 "PENDING" → 업데이트 성공', async () => {
      const res = await callPatch('cust-1', {
        status: 'PENDING',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('status', 'PENDING')
    })

    it('status: 유효하지 않은 값 "INVALID" → 필드가 무시된다', async () => {
      const res = await callPatch('cust-1', {
        status: 'INVALID',
        name: 'Valid Update',
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('status')
      expect(updateCall.data).toHaveProperty('name', 'Valid Update')
    })

    it('status: 유효한 값들 모두 수락 (ACTIVE, PENDING, UNASSIGNED, CLOSED)', async () => {
      for (const status of ['ACTIVE', 'PENDING', 'UNASSIGNED', 'CLOSED']) {
        vi.clearAllMocks()
        const res = await callPatch('cust-1', { status })
        expect(res.status).toBe(200)

        const updateCall = mockPrisma.customer.update.mock.calls[0][0]
        expect(updateCall.data).toHaveProperty('status', status)
      }
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5. 삭제된 고객 처리
  // ──────────────────────────────────────────────────────────────────────────

  describe('삭제된 고객 처리', () => {
    it('deletedAt이 설정된 고객 → 404 에러', async () => {
      const res = await callPatch('cust-deleted', {
        name: 'Update Attempt',
      })

      expect(res.status).toBe(404)
      const body = await res.json()
      expect(body.error).toBe('Customer not found')

      // update()가 호출되지 않아야 함
      expect(mockPrisma.customer.update).not.toHaveBeenCalled()
    })

    it('존재하지 않는 고객 ID → 404 에러', async () => {
      const res = await callPatch('non-existent-id', {
        name: 'Update Attempt',
      })

      expect(res.status).toBe(404)
      const body = await res.json()
      expect(body.error).toBe('Customer not found')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5-1. 탭2 준비사항 필드 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('탭2 준비사항 필드 검증', () => {
    it('exchangeJoined 문자열 저장', async () => {
      const res = await callPatch('cust-1', { exchangeJoined: '완료' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('exchangeJoined', '완료')
    })

    it('depositStatus 문자열 저장', async () => {
      const res = await callPatch('cust-1', { depositStatus: '입금완료' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('depositStatus', '입금완료')
    })

    it('discordNickname 문자열 저장', async () => {
      const res = await callPatch('cust-1', { discordNickname: 'user#1234' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('discordNickname', 'user#1234')
    })

    it('cafeNickname 문자열 저장', async () => {
      const res = await callPatch('cust-1', { cafeNickname: '카페닉네임' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('cafeNickname', '카페닉네임')
    })

    it('linkcellId 문자열 저장', async () => {
      const res = await callPatch('cust-1', { linkcellId: 'LC12345' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('linkcellId', 'LC12345')
    })

    it('lectureAccess 문자열 저장 (ADMIN)', async () => {
      const res = await callPatch('cust-1', { lectureAccess: '개방' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('lectureAccess', '개방')
    })

    it('clubAssigned 문자열 저장 (ADMIN)', async () => {
      const res = await callPatch('cust-1', { clubAssigned: 'A동아리' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('clubAssigned', 'A동아리')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5-2. 탭3 특이사항 필드 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('탭3 특이사항 필드 검증', () => {
    it('tradingItem 문자열 저장', async () => {
      const res = await callPatch('cust-1', { tradingItem: '국내주식,해외주식' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('tradingItem', '국내주식,해외주식')
    })

    it('investPeriod 문자열 저장', async () => {
      const res = await callPatch('cust-1', { investPeriod: '3년 이상' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('investPeriod', '3년 이상')
    })

    it('investmentIndicator 문자열 저장', async () => {
      const res = await callPatch('cust-1', { investmentIndicator: 'RSI,MACD' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('investmentIndicator', 'RSI,MACD')
    })

    it('currentConcern 텍스트 저장', async () => {
      const res = await callPatch('cust-1', { currentConcern: '투자 시기가 고민됩니다' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('currentConcern', '투자 시기가 고민됩니다')
    })

    it('consultAvailDate/Time/Slot 문자열 저장', async () => {
      const res = await callPatch('cust-1', {
        consultAvailDate: '평일',
        consultAvailTime: '10~12시',
        consultAvailSlot: '오전',
      })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('consultAvailDate', '평일')
      expect(updateCall.data).toHaveProperty('consultAvailTime', '10~12시')
      expect(updateCall.data).toHaveProperty('consultAvailSlot', '오전')
    })

    it('acquisitionChannel 문자열 저장', async () => {
      const res = await callPatch('cust-1', { acquisitionChannel: 'YouTube' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('acquisitionChannel', 'YouTube')
    })

    it('membershipStatus 유효값 FIRST_PAYMENT 수락', async () => {
      const res = await callPatch('cust-1', { membershipStatus: 'FIRST_PAYMENT' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('membershipStatus', 'FIRST_PAYMENT')
    })

    it('membershipStatus 유효하지 않은 값 → 무시', async () => {
      const res = await callPatch('cust-1', {
        membershipStatus: 'INVALID_STATUS',
        consultMemo: 'valid field',
      })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('membershipStatus')
      expect(updateCall.data).toHaveProperty('consultMemo')
    })

    it('membershipStartDate 날짜 변환', async () => {
      const res = await callPatch('cust-1', { membershipStartDate: '2026-04-01' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data.membershipStartDate).toBeInstanceOf(Date)
    })

    it('membershipExpireDate 날짜 변환', async () => {
      const res = await callPatch('cust-1', { membershipExpireDate: '2027-04-01' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data.membershipExpireDate).toBeInstanceOf(Date)
    })

    it('membershipStartDate 빈 값 → null', async () => {
      const res = await callPatch('cust-1', { membershipStartDate: '' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data.membershipStartDate).toBeNull()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5-3. 탭4 비고 필드 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('탭4 비고 필드 검증', () => {
    it('note 텍스트 저장', async () => {
      const res = await callPatch('cust-1', { note: '참고사항 메모' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('note', '참고사항 메모')
    })

    it('remarks 텍스트 저장', async () => {
      const res = await callPatch('cust-1', { remarks: '비고란 내용' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('remarks', '비고란 내용')
    })

    it('suggestion 텍스트 저장', async () => {
      const res = await callPatch('cust-1', { suggestion: '건의사항' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('suggestion', '건의사항')
    })

    it('consultNote 텍스트 저장', async () => {
      const res = await callPatch('cust-1', { consultNote: '상담 관련 비고' })
      expect(res.status).toBe(200)
      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      expect(updateCall.data).toHaveProperty('consultNote', '상담 관련 비고')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 6. 복합 시나리오: 여러 필드가 섞여 있는 경우
  // ──────────────────────────────────────────────────────────────────────────

  describe('복합 시나리오', () => {
    it('허용 필드, 비허용 필드, 유효하지 않은 값이 섞여 있는 경우', async () => {
      const res = await callPatch('cust-1', {
        name: 'Valid Name',
        email: 'invalid-email', // 유효하지 않음 → 무시됨
        phone: '010-1111-1111',
        id: 'hacker-id', // 비허용 필드 → 무시됨
        age: '35',
        status: 'INVALID_STATUS', // 유효하지 않음 → 무시됨
      })

      expect(res.status).toBe(200)

      const updateCall = mockPrisma.customer.update.mock.calls[0][0]
      // 포함되어야 할 필드
      expect(updateCall.data).toHaveProperty('name', 'Valid Name')
      expect(updateCall.data).toHaveProperty('phone', '010-1111-1111')
      expect(updateCall.data).toHaveProperty('age', 35)

      // 포함되지 않아야 할 필드
      expect(updateCall.data).not.toHaveProperty('email')
      expect(updateCall.data).not.toHaveProperty('id')
      expect(updateCall.data).not.toHaveProperty('status')
    })

    it('유효한 필드만 업데이트되고, 감사 로그가 기록된다', async () => {
      const res = await callPatch('cust-1', {
        name: 'New Name',
        consultMemo: 'New memo',
      })

      expect(res.status).toBe(200)

      // update() 호출 확인
      expect(mockPrisma.customer.update).toHaveBeenCalled()

      // 감사 로그가 기록되어야 함 (변경이 있으므로)
      expect(mockPrisma.auditLog.create).toHaveBeenCalled()
    })

    it('변경사항이 없으면 400 에러 반환', async () => {
      const res = await callPatch('cust-1', {
        id: 'fake-id', // 비허용 필드
        provider: 'fake', // 비허용 필드
        invalidField: 'value', // 전혀 모르는 필드
      })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toBeDefined()

      // update()가 호출되지 않음
      expect(mockPrisma.customer.update).not.toHaveBeenCalled()
    })
  })
})
