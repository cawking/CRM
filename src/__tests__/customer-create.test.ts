/**
 * 고객 생성 API 단위테스트
 *
 * 검증 항목:
 * 1. 정상 생성 (name만, name+consultantId, name+phone+email)
 * 2. 필수 필드 검증 (name)
 * 3. 이름 길이 검증 (2~50자)
 * 4. phone/email 형식 검증
 * 5. consultantId → Assignment 생성 + status='ACTIVE'
 * 6. 유효하지 않은 consultantId → 400 + 고객 롤백
 * 7. 비ADMIN 접근 → 403
 * 8. 감사로그 CUSTOMER_CREATED 기록
 * 9. provider='manual', externalCustomerId 자동 생성
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

let createdCustomer: any = null

const mockPrisma = {
  customer: {
    create: vi.fn(({ data }: any) => {
      createdCustomer = { id: 'new-cust-1', ...data, createdAt: new Date(), updatedAt: new Date() }
      return Promise.resolve(createdCustomer)
    }),
    delete: vi.fn(() => Promise.resolve({})),
  },
  user: {
    findFirst: vi.fn(),
  },
  assignment: {
    create: vi.fn(() => Promise.resolve({ id: 'assign-1' })),
  },
  auditLog: {
    create: vi.fn(() => Promise.resolve({})),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

const mockAdminSession = {
  user: { id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'ADMIN' },
}

vi.mock('@/lib/auth-guard', () => ({
  requireAdmin: vi.fn(() =>
    Promise.resolve({ session: mockAdminSession, error: null })
  ),
  requireAuth: vi.fn(),
  requireConsultantOwnership: vi.fn(),
}))

// ─── audit mock ──────────────────────────────────────────────────────────────

vi.mock('@/lib/audit', () => ({
  logAudit: vi.fn(() => Promise.resolve()),
}))

// ─── sanitization mock (실제 함수 사용) ─────────────────────────────────────

// sanitization은 실제 함수를 사용하므로 모킹하지 않음

// ─── Route handler helper ────────────────────────────────────────────────────

async function callPost(body: Record<string, unknown>) {
  const { POST } = await import('@/app/api/customers/route')
  const req = new Request('http://localhost/api/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return POST(req as any)
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('고객 생성 API (POST /api/customers)', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    createdCustomer = null

    const { requireAdmin } = await import('@/lib/auth-guard')
    vi.mocked(requireAdmin).mockResolvedValue({
      session: mockAdminSession,
      error: null,
    } as any)

    // 기본: 조교 존재
    mockPrisma.user.findFirst.mockResolvedValue({
      id: 'consultant-1',
      role: 'CONSULTANT',
      name: '김조교',
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 1. 정상 생성
  // ──────────────────────────────────────────────────────────────────────────

  describe('정상 생성', () => {
    it('name만 제공 → 201, status=PENDING, provider=manual', async () => {
      const res = await callPost({ name: '홍길동' })

      expect(res.status).toBe(201)
      const body = await res.json()
      expect(body.id).toBeDefined()

      const createData = mockPrisma.customer.create.mock.calls[0][0].data
      expect(createData.name).toContain('홍길동')
      expect(createData.status).toBe('PENDING')
      expect(createData.provider).toBe('manual')
      expect(createData.externalCustomerId).toMatch(/^manual-/)
    })

    it('name + consultantId → 201, status=ACTIVE, Assignment 생성', async () => {
      const res = await callPost({ name: '김영희', consultantId: 'consultant-1' })

      expect(res.status).toBe(201)

      const createData = mockPrisma.customer.create.mock.calls[0][0].data
      expect(createData.status).toBe('ACTIVE')

      // Assignment 생성 확인
      expect(mockPrisma.assignment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          customerId: 'new-cust-1',
          consultantId: 'consultant-1',
          reason: 'MANUAL_OVERRIDE',
        }),
      })
    })

    it('name + phone + email → 201', async () => {
      const res = await callPost({
        name: '박철수',
        phone: '010-1234-5678',
        email: 'park@test.com',
      })

      expect(res.status).toBe(201)

      const createData = mockPrisma.customer.create.mock.calls[0][0].data
      expect(createData.phone).toBeDefined()
      expect(createData.email).toBeDefined()
    })

    it('seminarPaid=true → boolean true 변환', async () => {
      const res = await callPost({ name: '테스트', seminarPaid: true })

      expect(res.status).toBe(201)
      const createData = mockPrisma.customer.create.mock.calls[0][0].data
      expect(createData.seminarPaid).toBe(true)
    })

    it('seminarPaid 미지정 → false', async () => {
      const res = await callPost({ name: '테스트' })

      expect(res.status).toBe(201)
      const createData = mockPrisma.customer.create.mock.calls[0][0].data
      expect(createData.seminarPaid).toBe(false)
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 2. 입력 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('입력 검증', () => {
    it('name 누락 → 400', async () => {
      const res = await callPost({ phone: '01012345678' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('이름')
    })

    it('name 빈 문자열 → 400', async () => {
      const res = await callPost({ name: '' })

      expect(res.status).toBe(400)
    })

    it('name 공백만 → 400', async () => {
      const res = await callPost({ name: '   ' })

      expect(res.status).toBe(400)
    })

    it('name 1자 → 400 (2자 이상 필요)', async () => {
      const res = await callPost({ name: '홍' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('2자')
    })

    it('name 51자 → 400 (50자 이내)', async () => {
      const longName = '가'.repeat(51)
      const res = await callPost({ name: longName })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('50자')
    })

    it('유효하지 않은 phone → 400', async () => {
      const res = await callPost({ name: '테스트', phone: 'invalid' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('전화번호')
    })

    it('유효하지 않은 email → 400', async () => {
      const res = await callPost({ name: '테스트', email: 'not-email' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('이메일')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 3. 조교 배정 검증
  // ──────────────────────────────────────────────────────────────────────────

  describe('조교 배정 검증', () => {
    it('유효하지 않은 consultantId → 400 + 고객 롤백', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null)

      const res = await callPost({ name: '테스트', consultantId: 'invalid-id' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('조교')

      // 롤백: 생성된 고객 삭제
      expect(mockPrisma.customer.delete).toHaveBeenCalledWith({
        where: { id: 'new-cust-1' },
      })
    })

    it('consultantId 없으면 Assignment 생성하지 않음', async () => {
      await callPost({ name: '테스트' })

      expect(mockPrisma.assignment.create).not.toHaveBeenCalled()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 4. 감사로그
  // ──────────────────────────────────────────────────────────────────────────

  describe('감사로그', () => {
    it('생성 성공 시 CUSTOMER_CREATED 감사로그 기록', async () => {
      await callPost({ name: '홍길동' })

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CUSTOMER_CREATED',
        'Customer',
        'new-cust-1',
        expect.objectContaining({ source: 'manual' }),
      )
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5. 권한
  // ──────────────────────────────────────────────────────────────────────────

  describe('권한', () => {
    it('비ADMIN 접근 → 에러 응답', async () => {
      const { requireAdmin } = await import('@/lib/auth-guard')
      const errorResponse = new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
      vi.mocked(requireAdmin).mockResolvedValue({
        session: null,
        error: errorResponse,
      } as any)

      const res = await callPost({ name: '테스트' })

      expect(res.status).toBe(403)
      expect(mockPrisma.customer.create).not.toHaveBeenCalled()
    })
  })
})
