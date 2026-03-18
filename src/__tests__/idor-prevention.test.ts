/**
 * IDOR 방지 테스트 (Insecure Direct Object Reference Prevention)
 *
 * 검증 항목:
 * 1. GET /api/customers/[id] → 컨설턴트가 미배정 고객 조회 시 403
 * 2. PATCH /api/customers/[id] → 컨설턴트가 미배정 고객 수정 시 403
 * 3. DELETE /api/customers/[id] → 컨설턴트가 삭제 시도 시 403 (ADMIN only)
 * 4. GET /api/customers/[id]/logs → 컨설턴트가 미배정 고객 상담로그 조회 시 403
 * 5. POST /api/customers/[id]/logs → 컨설턴트가 미배정 고객에 상담로그 작성 시 403
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock (고객 및 상담 로그) ─────────────────────────────────────────

const mockCustomers: any[] = []
let mockCustomerIdCounter = 1

const mockLogs: any[] = []
let mockLogIdCounter = 1

const mockPrisma = {
  customer: {
    findUnique: vi.fn(({ where }: any) => {
      const customer = mockCustomers.find((c) => c.id === where.id && !c.deletedAt)
      return Promise.resolve(customer || null)
    }),
    update: vi.fn(({ where, data }: any) => {
      const customer = mockCustomers.find((c) => c.id === where.id && !c.deletedAt)
      if (customer) {
        Object.assign(customer, data)
      }
      return Promise.resolve(customer)
    }),
  },
  consultationLog: {
    findMany: vi.fn(({ where, orderBy }: any) => {
      let result = mockLogs.filter((l) => l.customerId === where.customerId)
      if (orderBy?.createdAt === 'asc') {
        result = [...result].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      }
      return Promise.resolve(result)
    }),
    create: vi.fn(({ data, include }: any) => {
      const log = {
        id: `log-${mockLogIdCounter++}`,
        customerId: data.customerId,
        authorId: data.authorId,
        content: data.content,
        source: data.source ?? 'MANUAL',
        logType: data.logType ?? null,
        supersedesLogId: data.supersedesLogId ?? null,
        createdAt: new Date(),
        author: { id: data.authorId, name: 'Test Consultant', role: 'CONSULTANT' },
      }
      mockLogs.push(log)
      return Promise.resolve(log)
    }),
  },
  auditLog: {
    create: vi.fn(() => Promise.resolve({})),
  },
  assignment: {
    updateMany: vi.fn(() => Promise.resolve({ count: 1 })),
  },
  $transaction: vi.fn((operations: any) => {
    return Promise.resolve([]) as any
  }),
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

const mockConsultantSession = {
  user: { id: 'consultant-1', name: 'Test Consultant', email: 'consultant@example.com', role: 'CONSULTANT' },
}

const mockAdminSession = {
  user: { id: 'admin-1', name: 'Test Admin', email: 'admin@example.com', role: 'ADMIN' },
}

const mockAuthGuardFunctions = {
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
  requireConsultantOwnership: vi.fn(),
}

vi.mock('@/lib/auth-guard', () => mockAuthGuardFunctions)

// ─── audit mock ───────────────────────────────────────────────────────────────

vi.mock('@/lib/audit', () => ({
  logAudit: vi.fn(() => Promise.resolve({})),
}))

// ─── 테스트 데이터 초기화 ──────────────────────────────────────────────────────

function createMockCustomer(id: string, consultantId?: string) {
  const customer = {
    id,
    name: '테스트 고객',
    phone: '010-1234-5678',
    email: 'customer@example.com',
    status: 'ACTIVE',
    deletedAt: null,
    adminMemo: '관리자 메모',
    consultMemo: '상담 메모',
    version: 1,
    seminarPaid: false,
    callStatus: 'PENDING',
    seminarDate: null,
    attendanceConfirmed: false,
    suggestion: null,
    tradingItem: null,
    futuresExperience: null,
    seed: null,
    investmentStyle: null,
    exchangeEmail: null,
    exchangeJoined: false,
    depositStatus: false,
    alumniJoined: false,
    discordNickname: null,
    discordAuthorized: false,
    cafeNickname: null,
    cafeUpgraded: false,
    linkcellId: null,
    lectureAccess: false,
    clubAssigned: false,
    note: null,
    remarks: null,
    marketingConsent: false,
    utmSource: null,
    currentConcern: null,
    investmentIndicator: null,
    age: null,
    consultAvailDate: null,
    consultAvailTime: null,
    consultAvailSlot: null,
    consultNote: null,
    acquisitionChannel: null,
    termsConsent: false,
    privacyConsent: false,
    membershipStatus: null,
    membershipStartDate: null,
    membershipExpireDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    assignments: consultantId ? [{ id: 'assign-1', consultantId, customerId: id, createdAt: new Date(), activeTo: null, consultant: { id: consultantId, name: 'Test Consultant', email: 'consultant@example.com' } }] : [],
  }
  return customer
}

// ─── 헬퍼 함수 ─────────────────────────────────────────────────────────────────

async function callCustomerGet(customerId: string) {
  const { GET } = await import('@/app/api/customers/[id]/route')
  const req = new Request(`http://localhost/api/customers/${customerId}`)
  const params = Promise.resolve({ id: customerId })
  return GET(req as any, { params })
}

async function callCustomerPatch(customerId: string, body: Record<string, unknown>) {
  const { PATCH } = await import('@/app/api/customers/[id]/route')
  const req = new Request(`http://localhost/api/customers/${customerId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const params = Promise.resolve({ id: customerId })
  return PATCH(req as any, { params })
}

async function callCustomerDelete(customerId: string) {
  const { DELETE } = await import('@/app/api/customers/[id]/route')
  const req = new Request(`http://localhost/api/customers/${customerId}`, { method: 'DELETE' })
  const params = Promise.resolve({ id: customerId })
  return DELETE(req as any, { params })
}

async function callLogsGet(customerId: string) {
  const { GET } = await import('@/app/api/customers/[id]/logs/route')
  const req = new Request(`http://localhost/api/customers/${customerId}/logs`)
  const params = Promise.resolve({ id: customerId })
  return GET(req as any, { params })
}

async function callLogsPost(customerId: string, body: Record<string, unknown>) {
  const { POST } = await import('@/app/api/customers/[id]/logs/route')
  const req = new Request(`http://localhost/api/customers/${customerId}/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const params = Promise.resolve({ id: customerId })
  return POST(req as any, { params })
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('IDOR 방지 테스트 (직렬화된 객체 참조 공격 방지)', () => {
  beforeEach(async () => {
    // 테스트 데이터 초기화
    mockCustomers.length = 0
    mockLogs.length = 0
    mockCustomerIdCounter = 1
    mockLogIdCounter = 1
    
    // Mock 함수 초기화
    vi.clearAllMocks()
    
    // 테스트 데이터 생성
    // 고객 1: 컨설턴트 1에게 배정됨
    mockCustomers.push(createMockCustomer('customer-1', 'consultant-1'))
    // 고객 2: 컨설턴트 2에게 배정됨
    mockCustomers.push(createMockCustomer('customer-2', 'consultant-2'))
    // 고객 3: 미배정
    mockCustomers.push(createMockCustomer('customer-3', undefined))
    
    // Mock Prisma findUnique를 고객 배정 정보 포함하도록 업데이트
    mockPrisma.customer.findUnique.mockImplementation(({ where }: any) => {
      const customer = mockCustomers.find((c) => c.id === where.id && !c.deletedAt)
      return Promise.resolve(customer || null)
    })
  })

  // ── 1번 테스트: GET /api/customers/[id] → 본인 배정 고객 조회 성공 (200) ────
  it('1️⃣ GET /api/customers/[id] - 본인 배정 고객 조회 성공 (200)', async () => {
    // Arrange: 컨설턴트 1이 본인의 고객 1을 조회
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: mockConsultantSession,
      error: null,
    })

    // Act
    const res = await callCustomerGet('customer-1')

    // Assert
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.id).toBe('customer-1')
    expect(data.name).toBe('테스트 고객')
  })

  // ── 2번 테스트: GET /api/customers/[id] → 타인 배정 고객 조회 실패 (403) ────
  it('2️⃣ GET /api/customers/[id] - 타인 배정 고객 조회 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 타인(컨설턴트 2)의 고객 2를 조회 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callCustomerGet('customer-2')

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.customer.findUnique).not.toHaveBeenCalled()
  })

  // ── 3번 테스트: GET /api/customers/[id] → 미배정 고객 조회 실패 (403) ────────
  it('3️⃣ GET /api/customers/[id] - 미배정 고객 조회 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 미배정 고객 3을 조회 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callCustomerGet('customer-3')

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.customer.findUnique).not.toHaveBeenCalled()
  })

  // ── 4번 테스트: PATCH /api/customers/[id] → 본인 배정 고객 수정 성공 (200) ─
  it('4️⃣ PATCH /api/customers/[id] - 본인 배정 고객 수정 성공 (200)', async () => {
    // Arrange: 컨설턴트 1이 본인의 고객 1의 consultMemo 수정
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: mockConsultantSession,
      error: null,
    })

    // Act
    const res = await callCustomerPatch('customer-1', { consultMemo: '수정된 상담 메모' })

    // Assert
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(mockPrisma.customer.update).toHaveBeenCalled()
  })

  // ── 5번 테스트: PATCH /api/customers/[id] → 타인 배정 고객 수정 실패 (403) ──
  it('5️⃣ PATCH /api/customers/[id] - 타인 배정 고객 수정 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 타인(컨설턴트 2)의 고객 2 수정 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callCustomerPatch('customer-2', { consultMemo: '악의적 수정' })

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.customer.update).not.toHaveBeenCalled()
  })

  // ── 6번 테스트: PATCH /api/customers/[id] → 미배정 고객 수정 실패 (403) ─────
  it('6️⃣ PATCH /api/customers/[id] - 미배정 고객 수정 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 미배정 고객 3 수정 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callCustomerPatch('customer-3', { consultMemo: '악의적 수정' })

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.customer.update).not.toHaveBeenCalled()
  })

  // ── 7번 테스트: DELETE /api/customers/[id] → 컨설턴트 삭제 시도 실패 (403) ──
  it('7️⃣ DELETE /api/customers/[id] - 컨설턴트 삭제 시도 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 고객 1 삭제 시도 (고객 배정과 무관하게 ADMIN only)
    vi.mocked(mockAuthGuardFunctions.requireAdmin).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callCustomerDelete('customer-1')

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.assignment.updateMany).not.toHaveBeenCalled()
    expect(mockPrisma.$transaction).not.toHaveBeenCalled()
  })

  // ── 8번 테스트: DELETE /api/customers/[id] → 관리자 삭제 성공 (200) ──────────
  it('8️⃣ DELETE /api/customers/[id] - 관리자 삭제 성공 (200)', async () => {
    // Arrange: ADMIN이 고객 1 삭제
    vi.mocked(mockAuthGuardFunctions.requireAdmin).mockResolvedValueOnce({
      session: mockAdminSession,
      error: null,
    })

    mockPrisma.$transaction.mockResolvedValueOnce([
      { count: 1 }, // assignment updateMany
      { id: 'customer-1', deletedAt: new Date(), name: '테스트 고객' }, // customer update
    ])

    // Act
    const res = await callCustomerDelete('customer-1')

    // Assert
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(mockPrisma.$transaction).toHaveBeenCalled()
  })

  // ── 9번 테스트: GET /api/customers/[id]/logs → 본인 배정 고객 로그 조회 성공 (200) ─
  it('9️⃣ GET /api/customers/[id]/logs - 본인 배정 고객 로그 조회 성공 (200)', async () => {
    // Arrange: 컨설턴트 1이 본인의 고객 1의 상담 로그 조회
    mockLogs.push({
      id: 'log-1',
      customerId: 'customer-1',
      content: '상담 기록',
      createdAt: new Date(),
      author: { id: 'consultant-1', name: 'Test Consultant', role: 'CONSULTANT' },
    })

    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: mockConsultantSession,
      error: null,
    })

    // Act
    const res = await callLogsGet('customer-1')

    // Assert
    expect(res.status).toBe(200)
    const logs = await res.json()
    expect(Array.isArray(logs)).toBe(true)
    expect(logs[0].customerId).toBe('customer-1')
  })

  // ── 10번 테스트: GET /api/customers/[id]/logs → 타인 배정 고객 로그 조회 실패 (403) ─
  it('🔟 GET /api/customers/[id]/logs - 타인 배정 고객 로그 조회 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 타인(컨설턴트 2)의 고객 2 로그 조회 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callLogsGet('customer-2')

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.consultationLog.findMany).not.toHaveBeenCalled()
  })

  // ── 11번 테스트: GET /api/customers/[id]/logs → 미배정 고객 로그 조회 실패 (403) ───
  it('1️⃣1️⃣ GET /api/customers/[id]/logs - 미배정 고객 로그 조회 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 미배정 고객 3의 로그 조회 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callLogsGet('customer-3')

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.consultationLog.findMany).not.toHaveBeenCalled()
  })

  // ── 12번 테스트: POST /api/customers/[id]/logs → 본인 배정 고객 로그 작성 성공 (201) ─
  it('1️⃣2️⃣ POST /api/customers/[id]/logs - 본인 배정 고객 로그 작성 성공 (201)', async () => {
    // Arrange: 컨설턴트 1이 본인의 고객 1에 상담 로그 작성
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: mockConsultantSession,
      error: null,
    })

    // Act
    const res = await callLogsPost('customer-1', { content: '새로운 상담 기록' })

    // Assert
    expect(res.status).toBe(201)
    const log = await res.json()
    expect(log.id).toBeDefined()
    expect(log.customerId).toBe('customer-1')
    expect(log.content).toBe('새로운 상담 기록')
    expect(mockPrisma.consultationLog.create).toHaveBeenCalled()
  })

  // ── 13번 테스트: POST /api/customers/[id]/logs → 타인 배정 고객 로그 작성 실패 (403) ──
  it('1️⃣3️⃣ POST /api/customers/[id]/logs - 타인 배정 고객 로그 작성 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 타인(컨설턴트 2)의 고객 2에 로그 작성 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callLogsPost('customer-2', { content: '악의적 로그' })

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.consultationLog.create).not.toHaveBeenCalled()
  })

  // ── 14번 테스트: POST /api/customers/[id]/logs → 미배정 고객 로그 작성 실패 (403) ────
  it('1️⃣4️⃣ POST /api/customers/[id]/logs - 미배정 고객 로그 작성 실패 (403)', async () => {
    // Arrange: 컨설턴트 1이 미배정 고객 3에 로그 작성 시도
    vi.mocked(mockAuthGuardFunctions.requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    })

    // Act
    const res = await callLogsPost('customer-3', { content: '악의적 로그' })

    // Assert
    expect(res.status).toBe(403)
    expect(mockPrisma.consultationLog.create).not.toHaveBeenCalled()
  })
})
