/**
 * 조교 CRUD API 단위테스트
 *
 * POST /api/consultants — 조교 생성
 * PATCH /api/consultants/[id] — 조교 수정
 *
 * 검증 항목:
 * 1. 생성: name/email/phone/password 검증, 중복이메일 409, 감사로그
 * 2. 수정: name/email/phone/bank/password, 각 감사로그 액션별 확인
 * 3. isActive OFF → 배정해제
 * 4. CONSULTANT 본인 수정 범위 제한
 * 5. 권한 제어
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockConsultant = {
  id: 'consultant-1',
  name: '김조교',
  email: 'kim@test.com',
  phone: '01012345678',
  bankName: '국민은행',
  bankAccount: '123-456-789',
  role: 'CONSULTANT',
  isActive: true,
  isAssignable: true,
  mustChangePassword: false,
  createdAt: new Date('2026-01-01'),
}

const mockPrisma = {
  user: {
    findMany: vi.fn(() => Promise.resolve([mockConsultant])),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(({ data }: any) =>
      Promise.resolve({
        id: 'new-consultant-1',
        ...data,
        createdAt: new Date(),
        _count: { assignments: 0 },
      })
    ),
    update: vi.fn(({ data }: any) =>
      Promise.resolve({
        ...mockConsultant,
        ...data,
        _count: { assignments: 0 },
      })
    ),
  },
  assignment: {
    updateMany: vi.fn(() => Promise.resolve({ count: 2 })),
  },
  auditLog: {
    create: vi.fn(() => Promise.resolve({})),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

vi.mock('@/lib/auth-guard', () => ({
  requireAdmin: vi.fn(() =>
    Promise.resolve({
      session: { user: { id: 'admin-1', name: 'Admin', role: 'ADMIN' } },
      error: null,
    })
  ),
  requireAuth: vi.fn(() =>
    Promise.resolve({
      session: { user: { id: 'admin-1', name: 'Admin', role: 'ADMIN' } },
      error: null,
    })
  ),
  requireConsultantOwnership: vi.fn(),
}))

// ─── audit mock ──────────────────────────────────────────────────────────────

vi.mock('@/lib/audit', () => ({
  logAudit: vi.fn(() => Promise.resolve()),
}))

// ─── bcrypt mock ─────────────────────────────────────────────────────────────

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(() => Promise.resolve('$2b$12$hashed_password')),
  },
}))

// ─── Route handler helpers ───────────────────────────────────────────────────

async function callPost(body: Record<string, unknown>) {
  const mod = await import('@/app/api/consultants/route')
  const req = new Request('http://localhost/api/consultants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return mod.POST(req as any)
}

async function callPatch(consultantId: string, body: Record<string, unknown>) {
  const mod = await import('@/app/api/consultants/[id]/route')
  const req = new Request(`http://localhost/api/consultants/${consultantId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const params = Promise.resolve({ id: consultantId })
  return mod.PATCH(req as any, { params })
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('조교 생성 API (POST /api/consultants)', () => {
  const validBody = {
    name: '박조교',
    email: 'park@test.com',
    phone: '010-9876-5432',
    password: 'Test1234!',
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const { requireAdmin } = await import('@/lib/auth-guard')
    vi.mocked(requireAdmin).mockResolvedValue({
      session: { user: { id: 'admin-1', name: 'Admin', role: 'ADMIN' } },
      error: null,
    } as any)

    mockPrisma.user.findUnique.mockResolvedValue(null) // 중복 없음
  })

  it('정상 생성 → 201', async () => {
    const res = await callPost(validBody)

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.name).toBe('박조교')
    expect(body.email).toBe('park@test.com')
  })

  it('이메일 소문자 변환 확인', async () => {
    const res = await callPost({ ...validBody, email: 'PARK@Test.COM' })

    expect(res.status).toBe(201)
    const createCall = mockPrisma.user.create.mock.calls[0][0]
    expect(createCall.data.email).toBe('park@test.com')
  })

  it('전화번호 하이픈 제거 확인', async () => {
    const res = await callPost(validBody)

    expect(res.status).toBe(201)
    const createCall = mockPrisma.user.create.mock.calls[0][0]
    expect(createCall.data.phone).toBe('01098765432')
  })

  it('mustChangePassword = true 기본값', async () => {
    await callPost(validBody)

    const createCall = mockPrisma.user.create.mock.calls[0][0]
    expect(createCall.data.mustChangePassword).toBe(true)
  })

  it('bcrypt 해시 처리 확인', async () => {
    await callPost(validBody)

    const createCall = mockPrisma.user.create.mock.calls[0][0]
    expect(createCall.data.password).toBe('$2b$12$hashed_password')
  })

  it('감사로그 CONSULTANT_CREATED 기록', async () => {
    await callPost(validBody)

    const { logAudit } = await import('@/lib/audit')
    expect(logAudit).toHaveBeenCalledWith(
      'admin-1',
      'CONSULTANT_CREATED',
      'consultant',
      'new-consultant-1',
      expect.objectContaining({ name: '박조교' }),
    )
  })

  // ── 검증 실패 ──

  it('name 누락 → 400', async () => {
    const res = await callPost({ ...validBody, name: '' })
    expect(res.status).toBe(400)
  })

  it('email 누락 → 400', async () => {
    const res = await callPost({ ...validBody, email: '' })
    expect(res.status).toBe(400)
  })

  it('email 형식 오류 → 400', async () => {
    const res = await callPost({ ...validBody, email: 'invalid-email' })
    expect(res.status).toBe(400)
  })

  it('phone 누락 → 400', async () => {
    const res = await callPost({ ...validBody, phone: '' })
    expect(res.status).toBe(400)
  })

  it('phone 형식 오류 → 400', async () => {
    const res = await callPost({ ...validBody, phone: '02-1234-5678' })
    expect(res.status).toBe(400)
  })

  it('password 8자 미만 → 400', async () => {
    const res = await callPost({ ...validBody, password: 'short' })
    expect(res.status).toBe(400)
  })

  it('password 누락 → 400', async () => {
    const res = await callPost({ ...validBody, password: undefined })
    expect(res.status).toBe(400)
  })

  it('중복 이메일 → 409', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing', email: 'park@test.com' })

    const res = await callPost(validBody)

    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('email')
  })

  it('비ADMIN 접근 → 에러 응답', async () => {
    const { requireAdmin } = await import('@/lib/auth-guard')
    const errorResponse = new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
    vi.mocked(requireAdmin).mockResolvedValue({
      session: null,
      error: errorResponse,
    } as any)

    const res = await callPost(validBody)

    expect(res.status).toBe(403)
    expect(mockPrisma.user.create).not.toHaveBeenCalled()
  })
})

describe('조교 수정 API (PATCH /api/consultants/[id])', () => {
  beforeEach(async () => {
    vi.clearAllMocks()

    // 기본: ADMIN 세션
    const { requireAuth } = await import('@/lib/auth-guard')
    vi.mocked(requireAuth).mockResolvedValue({
      session: { user: { id: 'admin-1', name: 'Admin', role: 'ADMIN' } },
      error: null,
    } as any)

    // 대상 조교 존재
    mockPrisma.user.findUnique.mockResolvedValue(mockConsultant)
  })

  // ── ADMIN 수정 ──

  describe('ADMIN 수정', () => {
    it('name 수정 → 200 + CONSULTANT_UPDATED 감사로그', async () => {
      const res = await callPatch('consultant-1', { name: '이조교' })

      expect(res.status).toBe(200)
      const updateCall = mockPrisma.user.update.mock.calls[0][0]
      expect(updateCall.data.name).toBe('이조교')

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CONSULTANT_UPDATED',
        'consultant',
        'consultant-1',
        expect.objectContaining({ fields: expect.arrayContaining(['name']) }),
      )
    })

    it('isActive false → 배정 해제 + 200', async () => {
      const res = await callPatch('consultant-1', { isActive: false })

      expect(res.status).toBe(200)

      // 배정 해제 확인
      expect(mockPrisma.assignment.updateMany).toHaveBeenCalledWith({
        where: { consultantId: 'consultant-1', activeTo: null },
        data: { activeTo: expect.any(Date) },
      })
    })

    it('isAssignable 수정 → 200', async () => {
      const res = await callPatch('consultant-1', { isAssignable: false })

      expect(res.status).toBe(200)
      const updateCall = mockPrisma.user.update.mock.calls[0][0]
      expect(updateCall.data.isAssignable).toBe(false)
    })

    it('email 변경 → CONSULTANT_EMAIL_CHANGED 감사로그', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(mockConsultant) // 대상 조교 조회
        .mockResolvedValueOnce(null) // 중복 이메일 확인

      const res = await callPatch('consultant-1', { email: 'new@test.com' })

      expect(res.status).toBe(200)

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CONSULTANT_EMAIL_CHANGED',
        'consultant',
        'consultant-1',
        expect.objectContaining({
          oldEmail: 'kim@test.com',
          newEmail: 'new@test.com',
        }),
      )
    })

    it('중복 이메일로 변경 → 409', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(mockConsultant) // 대상 조교
        .mockResolvedValueOnce({ id: 'other', email: 'existing@test.com' }) // 중복

      const res = await callPatch('consultant-1', { email: 'existing@test.com' })

      expect(res.status).toBe(409)
    })

    it('phone 변경 → CONSULTANT_PHONE_CHANGED 감사로그', async () => {
      const res = await callPatch('consultant-1', { phone: '010-5555-5555' })

      expect(res.status).toBe(200)

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CONSULTANT_PHONE_CHANGED',
        'consultant',
        'consultant-1',
        expect.objectContaining({
          oldPhone: '01012345678',
          newPhone: '01055555555',
        }),
      )
    })

    it('phone 형식 오류 → 400', async () => {
      const res = await callPatch('consultant-1', { phone: '02-1234' })

      expect(res.status).toBe(400)
      expect(mockPrisma.user.update).not.toHaveBeenCalled()
    })

    it('bankName/bankAccount 변경 → CONSULTANT_BANK_CHANGED 감사로그', async () => {
      const res = await callPatch('consultant-1', {
        bankName: '신한은행',
        bankAccount: '111-222-333',
      })

      expect(res.status).toBe(200)

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CONSULTANT_BANK_CHANGED',
        'consultant',
        'consultant-1',
        expect.objectContaining({
          oldBankName: '국민은행',
          newBankName: '신한은행',
        }),
      )
    })

    it('password 초기화 → CONSULTANT_PASSWORD_RESET 감사로그', async () => {
      const res = await callPatch('consultant-1', { password: 'whry1234!' })

      expect(res.status).toBe(200)

      const { logAudit } = await import('@/lib/audit')
      expect(logAudit).toHaveBeenCalledWith(
        'admin-1',
        'CONSULTANT_PASSWORD_RESET',
        'consultant',
        'consultant-1',
        expect.objectContaining({ consultantName: '김조교' }),
      )
    })

    it('password 8자 미만 → 400', async () => {
      const res = await callPatch('consultant-1', { password: 'short' })

      expect(res.status).toBe(400)
      expect(mockPrisma.user.update).not.toHaveBeenCalled()
    })
  })

  // ── CONSULTANT 본인 수정 ──

  describe('CONSULTANT 본인 수정', () => {
    beforeEach(async () => {
      const { requireAuth } = await import('@/lib/auth-guard')
      vi.mocked(requireAuth).mockResolvedValue({
        session: { user: { id: 'consultant-1', name: '김조교', role: 'CONSULTANT' } },
        error: null,
      } as any)
    })

    it('본인 phone 수정 → 200', async () => {
      const res = await callPatch('consultant-1', { phone: '010-1111-2222' })

      expect(res.status).toBe(200)
      const updateCall = mockPrisma.user.update.mock.calls[0][0]
      expect(updateCall.data.phone).toBe('01011112222')
    })

    it('본인 bankName/bankAccount 수정 → 200', async () => {
      const res = await callPatch('consultant-1', {
        bankName: '우리은행',
        bankAccount: '999-888-777',
      })

      expect(res.status).toBe(200)
    })

    it('본인이 name/isActive/isAssignable 수정 시도 → 무시 (admin-only)', async () => {
      const res = await callPatch('consultant-1', {
        name: '해커',
        isActive: false,
        isAssignable: false,
        phone: '010-3333-4444', // 이것만 적용
      })

      expect(res.status).toBe(200)
      const updateCall = mockPrisma.user.update.mock.calls[0][0]
      expect(updateCall.data).not.toHaveProperty('name')
      expect(updateCall.data).not.toHaveProperty('isActive')
      expect(updateCall.data).not.toHaveProperty('isAssignable')
      expect(updateCall.data.phone).toBe('01033334444')
    })

    it('다른 조교 수정 시도 → 403', async () => {
      const res = await callPatch('consultant-other', { phone: '010-1111-2222' })

      expect(res.status).toBe(403)
      expect(mockPrisma.user.update).not.toHaveBeenCalled()
    })
  })

  // ── 기타 ──

  describe('기타', () => {
    it('존재하지 않는 ID → 404', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null)

      const res = await callPatch('non-existent', { name: '테스트' })

      expect(res.status).toBe(404)
    })

    it('유효한 수정 필드가 없으면 → 400', async () => {
      const res = await callPatch('consultant-1', { unknownField: 'value' })

      expect(res.status).toBe(400)
      expect(mockPrisma.user.update).not.toHaveBeenCalled()
    })

    it('미인증 접근 → 에러 응답', async () => {
      const { requireAuth } = await import('@/lib/auth-guard')
      const errorResponse = new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      vi.mocked(requireAuth).mockResolvedValue({
        session: null,
        error: errorResponse,
      } as any)

      const res = await callPatch('consultant-1', { name: '테스트' })

      expect(res.status).toBe(401)
    })
  })
})
