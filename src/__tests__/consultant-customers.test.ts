/**
 * 조교별 고객 목록 API 단위테스트
 *
 * 검증 항목:
 * 1. ADMIN 조회 → 배정된 고객 목록 반환
 * 2. 활성 배정(activeTo=null)만 조회
 * 3. 배정 없는 조교 → 빈 배열
 * 4. 응답에 id, name, phone 필드 포함
 * 5. 비ADMIN 접근 → 403
 * 6. 미인증 접근 → 401
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockAssignments = [
  {
    id: 'assign-1',
    consultantId: 'consultant-1',
    customerId: 'cust-1',
    activeTo: null,
    createdAt: new Date('2026-03-01'),
    customer: { id: 'cust-1', name: '홍길동', phone: '01012345678' },
  },
  {
    id: 'assign-2',
    consultantId: 'consultant-1',
    customerId: 'cust-2',
    activeTo: null,
    createdAt: new Date('2026-02-15'),
    customer: { id: 'cust-2', name: '김영희', phone: '01098765432' },
  },
]

const mockPrisma = {
  assignment: {
    findMany: vi.fn(() => Promise.resolve(mockAssignments)),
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

async function callGet(consultantId: string) {
  const { GET } = await import('@/app/api/consultants/[id]/customers/route')
  const req = new Request(`http://localhost/api/consultants/${consultantId}/customers`)
  const params = Promise.resolve({ id: consultantId })
  return GET(req as any, { params })
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('조교별 고객 목록 API (GET /api/consultants/[id]/customers)', () => {
  const adminSession = {
    user: { id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'ADMIN' },
  }

  const consultantSession = {
    user: { id: 'consultant-1', name: 'Consultant', email: 'c@test.com', role: 'CONSULTANT' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServerSession.mockResolvedValue(adminSession)
    mockPrisma.assignment.findMany.mockResolvedValue(mockAssignments)
  })

  it('ADMIN이 조회 → 배정된 고객 목록 반환', async () => {
    const res = await callGet('consultant-1')

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toHaveLength(2)
    expect(body[0]).toHaveProperty('id', 'cust-1')
    expect(body[0]).toHaveProperty('name', '홍길동')
    expect(body[1]).toHaveProperty('id', 'cust-2')
  })

  it('activeTo=null 조건으로만 조회한다', async () => {
    await callGet('consultant-1')

    const findManyCall = mockPrisma.assignment.findMany.mock.calls[0][0]
    expect(findManyCall.where.activeTo).toBeNull()
    expect(findManyCall.where.consultantId).toBe('consultant-1')
  })

  it('배정 없는 조교 → 빈 배열', async () => {
    mockPrisma.assignment.findMany.mockResolvedValue([])

    const res = await callGet('consultant-no-assign')

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual([])
  })

  it('createdAt desc 정렬 조건 확인', async () => {
    await callGet('consultant-1')

    const findManyCall = mockPrisma.assignment.findMany.mock.calls[0][0]
    expect(findManyCall.orderBy.createdAt).toBe('desc')
  })

  it('응답에 id, name, phone 필드 포함', async () => {
    const res = await callGet('consultant-1')
    const body = await res.json()

    for (const customer of body) {
      expect(customer).toHaveProperty('id')
      expect(customer).toHaveProperty('name')
      expect(customer).toHaveProperty('phone')
    }
  })

  it('null customer는 필터링된다', async () => {
    mockPrisma.assignment.findMany.mockResolvedValue([
      { ...mockAssignments[0] },
      { ...mockAssignments[1], customer: null },
    ])

    const res = await callGet('consultant-1')
    const body = await res.json()

    expect(body).toHaveLength(1)
    expect(body[0].id).toBe('cust-1')
  })

  it('비ADMIN (CONSULTANT) 접근 → 403', async () => {
    mockGetServerSession.mockResolvedValue(consultantSession)

    const res = await callGet('consultant-1')

    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.error).toBe('Forbidden')
  })

  it('미인증 접근 → 403 또는 401', async () => {
    mockGetServerSession.mockResolvedValue(null)

    const res = await callGet('consultant-1')

    expect([401, 403]).toContain(res.status)
  })
})
