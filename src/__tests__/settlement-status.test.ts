/**
 * 정산 상태 변경 API 단위테스트
 *
 * 검증 항목:
 * 1. PENDING → CONFIRMED 정상 전이
 * 2. CONFIRMED → PAID 정상 전이 + paidAt 설정
 * 3. 잘못된 상태 전이 (PENDING → PAID, PAID → CONFIRMED 등)
 * 4. 유효하지 않은 status 값
 * 5. 존재하지 않는 정산 ID
 * 6. 비ADMIN 접근 제한
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockSettlementPending = {
  id: 'settle-1',
  status: 'PENDING',
  amount: 50000,
  paidAt: null,
  payment: { settleAt: new Date('2026-03-01') },
}

const mockSettlementConfirmed = {
  id: 'settle-2',
  status: 'CONFIRMED',
  amount: 15000,
  paidAt: null,
  payment: { settleAt: new Date('2026-03-01') },
}

const mockSettlementPaid = {
  id: 'settle-3',
  status: 'PAID',
  amount: 15000,
  paidAt: new Date('2026-03-15'),
  payment: { settleAt: new Date('2026-03-01') },
}

const mockPrisma = {
  settlement: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── next-auth mock ──────────────────────────────────────────────────────────

const { mockGetServerSession } = vi.hoisted(() => ({
  mockGetServerSession: vi.fn(),
}))

vi.mock('next-auth', () => ({
  getServerSession: mockGetServerSession,
}))

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

// ─── Route handler helper ────────────────────────────────────────────────────

async function callPatch(settlementId: string, body: Record<string, unknown>) {
  const { PATCH } = await import('@/app/api/settlements/[id]/route')
  const req = new Request(`http://localhost/api/settlements/${settlementId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const params = Promise.resolve({ id: settlementId })
  return PATCH(req as any, { params })
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('정산 상태 변경 API (PATCH /api/settlements/[id])', () => {
  const adminSession = {
    user: { id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'ADMIN' },
  }

  const consultantSession = {
    user: { id: 'consultant-1', name: 'Consultant', email: 'consultant@test.com', role: 'CONSULTANT' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServerSession.mockResolvedValue(adminSession)
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 1. 정상 상태 전이
  // ──────────────────────────────────────────────────────────────────────────

  describe('정상 상태 전이', () => {
    it('PENDING → CONFIRMED 전이 성공', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementPending)
      mockPrisma.settlement.update.mockResolvedValue({
        ...mockSettlementPending,
        status: 'CONFIRMED',
      })

      const res = await callPatch('settle-1', { status: 'CONFIRMED' })

      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.status).toBe('CONFIRMED')

      expect(mockPrisma.settlement.update).toHaveBeenCalledWith({
        where: { id: 'settle-1' },
        data: { status: 'CONFIRMED' },
      })
    })

    it('CONFIRMED → PAID 전이 성공 + paidAt 설정', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementConfirmed)
      mockPrisma.settlement.update.mockResolvedValue({
        ...mockSettlementConfirmed,
        status: 'PAID',
        paidAt: new Date(),
      })

      const res = await callPatch('settle-2', { status: 'PAID' })

      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.status).toBe('PAID')

      // paidAt이 포함된 데이터로 update 호출 확인
      const updateCall = mockPrisma.settlement.update.mock.calls[0][0]
      expect(updateCall.data.status).toBe('PAID')
      expect(updateCall.data.paidAt).toBeInstanceOf(Date)
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 2. 잘못된 상태 전이
  // ──────────────────────────────────────────────────────────────────────────

  describe('잘못된 상태 전이', () => {
    it('PENDING → PAID 직접 전이 불가 → 400', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementPending)

      const res = await callPatch('settle-1', { status: 'PAID' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('CONFIRMED')
      expect(mockPrisma.settlement.update).not.toHaveBeenCalled()
    })

    it('CONFIRMED → CONFIRMED 중복 전이 불가 → 400', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementConfirmed)

      const res = await callPatch('settle-2', { status: 'CONFIRMED' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('PENDING')
      expect(mockPrisma.settlement.update).not.toHaveBeenCalled()
    })

    it('PAID → CONFIRMED 역방향 전이 불가 → 400', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementPaid)

      const res = await callPatch('settle-3', { status: 'CONFIRMED' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toBeDefined()
      expect(mockPrisma.settlement.update).not.toHaveBeenCalled()
    })

    it('PAID → PAID 중복 전이 불가 → 400', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(mockSettlementPaid)

      const res = await callPatch('settle-3', { status: 'PAID' })

      expect(res.status).toBe(400)
      expect(mockPrisma.settlement.update).not.toHaveBeenCalled()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 3. 유효하지 않은 입력
  // ──────────────────────────────────────────────────────────────────────────

  describe('유효하지 않은 입력', () => {
    it('유효하지 않은 status 값 "INVALID" → 400', async () => {
      const res = await callPatch('settle-1', { status: 'INVALID' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('Invalid status')
      expect(mockPrisma.settlement.findUnique).not.toHaveBeenCalled()
    })

    it('status 값 "PENDING" (허용 목록에 없음) → 400', async () => {
      const res = await callPatch('settle-1', { status: 'PENDING' })

      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toContain('Invalid status')
    })

    it('존재하지 않는 정산 ID → 404', async () => {
      mockPrisma.settlement.findUnique.mockResolvedValue(null)

      const res = await callPatch('non-existent', { status: 'CONFIRMED' })

      expect(res.status).toBe(404)
      const body = await res.json()
      expect(body.error).toBe('Not found')
      expect(mockPrisma.settlement.update).not.toHaveBeenCalled()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 4. 권한 제어
  // ──────────────────────────────────────────────────────────────────────────

  describe('권한 제어', () => {
    it('비ADMIN (CONSULTANT) 접근 → 401', async () => {
      mockGetServerSession.mockResolvedValue(consultantSession)

      const res = await callPatch('settle-1', { status: 'CONFIRMED' })

      expect(res.status).toBe(401)
      const body = await res.json()
      expect(body.error).toBe('Unauthorized')
      expect(mockPrisma.settlement.findUnique).not.toHaveBeenCalled()
    })

    it('미인증 접근 → 401', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const res = await callPatch('settle-1', { status: 'CONFIRMED' })

      expect(res.status).toBe(401)
      expect(mockPrisma.settlement.findUnique).not.toHaveBeenCalled()
    })
  })
})
