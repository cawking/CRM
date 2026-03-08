/**
 * Task 9: Append-only 상담 히스토리 테스트
 *
 * 검증 항목:
 * 1. POST /api/customers/:id/logs → 로그 생성 (append-only)
 * 2. 로그는 절대 수정/삭제 불가 (PUT/DELETE 엔드포인트 부재)
 * 3. supersedesLogId 정정 체인 — 새 로그가 기존 로그를 참조할 수 있음
 * 4. content 없이 POST → 400 반환
 * 5. GET → createdAt ASC 정렬 (시간순 타임라인)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockLogs: any[] = []
let mockLogIdCounter = 1

const mockPrisma = {
  auditLog: {
    create: vi.fn(() => Promise.resolve({})),
  },
  consultationLog: {
    findMany: vi.fn(({ where, orderBy }: any) => {
      let result = mockLogs.filter((l) => l.customerId === where.customerId)
      if (orderBy?.createdAt === 'asc') {
        result = [...result].sort(
          (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
        )
      }
      return Promise.resolve(result)
    }),
    create: vi.fn(({ data }: any) => {
      const log = {
        id: `log-${mockLogIdCounter++}`,
        customerId: data.customerId,
        authorId: data.authorId,
        content: data.content,
        source: data.source ?? 'MANUAL',
        supersedesLogId: data.supersedesLogId ?? null,
        createdAt: new Date(),
        author: { id: data.authorId, name: 'Test User', role: 'CONSULTANT' },
      }
      mockLogs.push(log)
      return Promise.resolve(log)
    }),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

const mockConsultantSession = {
  user: { id: 'user-1', name: 'Test User', email: 'test@example.com', role: 'CONSULTANT' },
}

vi.mock('@/lib/auth-guard', () => ({
  requireConsultantOwnership: vi.fn(() =>
    Promise.resolve({ session: mockConsultantSession, error: null })
  ),
}))

// ─── Route handler helpers ────────────────────────────────────────────────────

async function callGet(customerId: string) {
  const { GET } = await import('@/app/api/customers/[id]/logs/route')
  const req = new Request(`http://localhost/api/customers/${customerId}/logs`)
  const params = Promise.resolve({ id: customerId })
  return GET(req as any, { params })
}

async function callPost(customerId: string, body: Record<string, unknown>) {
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

describe('Append-only 상담 히스토리', () => {
  beforeEach(async () => {
    mockLogs.length = 0
    mockLogIdCounter = 1
    vi.clearAllMocks()

    // Reset mocks to default behavior after clearAllMocks
    const { requireConsultantOwnership } = await import('@/lib/auth-guard')
    vi.mocked(requireConsultantOwnership).mockResolvedValue({
      session: mockConsultantSession,
      error: null,
    } as any)
  })

  // ── 1. Append-only: POST는 항상 새 로그를 추가한다 ───────────────────────
  it('POST 로그 → 새 항목이 추가된다 (append-only)', async () => {
    const res = await callPost('customer-1', { content: '첫 번째 상담 내용' })
    expect(res.status).toBe(201)

    const body = await res.json()
    expect(body.id).toBeDefined()
    expect(body.content).toBe('첫 번째 상담 내용')
    expect(body.source).toBe('MANUAL')
    expect(mockPrisma.consultationLog.create).toHaveBeenCalledTimes(1)

    // 두 번 호출해도 각각 별도 레코드가 쌓인다
    await callPost('customer-1', { content: '두 번째 상담 내용' })
    expect(mockLogs).toHaveLength(2)
  })

  // ── 2. 로그 수정/삭제 엔드포인트 부재 검증 ───────────────────────────────
  it('logs route 모듈에는 PUT / DELETE 핸들러가 export되지 않는다', async () => {
    const routeModule = await import('@/app/api/customers/[id]/logs/route')
    expect((routeModule as any).PUT).toBeUndefined()
    expect((routeModule as any).DELETE).toBeUndefined()
    expect((routeModule as any).PATCH).toBeUndefined()
  })

  // ── 3. supersedesLogId 정정 체인 ─────────────────────────────────────────
  it('supersedesLogId로 기존 로그를 정정하는 새 로그를 추가할 수 있다', async () => {
    // 원본 로그 생성
    const firstRes = await callPost('customer-1', { content: '원본 상담 내용' })
    const firstLog = await firstRes.json()
    expect(firstLog.supersedesLogId).toBeNull()

    // 정정 로그 생성 (원본을 참조)
    const correctionRes = await callPost('customer-1', {
      content: '정정된 상담 내용',
      supersedesLogId: firstLog.id,
    })
    expect(correctionRes.status).toBe(201)

    const correctionLog = await correctionRes.json()
    expect(correctionLog.supersedesLogId).toBe(firstLog.id)
    expect(correctionLog.content).toBe('정정된 상담 내용')

    // 원본 로그는 삭제되지 않고 그대로 남는다 (append-only)
    expect(mockLogs).toHaveLength(2)
    expect(mockLogs[0].content).toBe('원본 상담 내용')
  })

  // ── 4. 정정 체인이 여러 단계로 이어진다 ──────────────────────────────────
  it('정정 체인: log1 → log2 → log3 순으로 쌓인다', async () => {
    const r1 = await callPost('customer-1', { content: '1차 상담' })
    const log1 = await r1.json()

    const r2 = await callPost('customer-1', {
      content: '1차 정정',
      supersedesLogId: log1.id,
    })
    const log2 = await r2.json()

    const r3 = await callPost('customer-1', {
      content: '2차 정정',
      supersedesLogId: log2.id,
    })
    const log3 = await r3.json()

    // 3개 모두 DB에 존재 (삭제/수정 없음)
    expect(mockLogs).toHaveLength(3)
    expect(log3.supersedesLogId).toBe(log2.id)
    expect(log2.supersedesLogId).toBe(log1.id)
    expect(log1.supersedesLogId).toBeNull()
  })

  // ── 5. content 없으면 400 ─────────────────────────────────────────────────
  it('content가 없으면 400을 반환한다', async () => {
    const res = await callPost('customer-1', {})
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/content/i)
    // 로그가 생성되지 않는다
    expect(mockLogs).toHaveLength(0)
  })

  // ── 6. 공백만 있는 content → 400 ─────────────────────────────────────────
  it('공백만 있는 content는 400을 반환한다', async () => {
    const res = await callPost('customer-1', { content: '   ' })
    expect(res.status).toBe(400)
    expect(mockLogs).toHaveLength(0)
  })

  // ── 7. GET → createdAt ASC 정렬 (타임라인 순서) ──────────────────────────
  it('GET → 로그가 createdAt ASC 순으로 반환된다', async () => {
    // 시간차를 두고 로그 3개 삽입
    const t = Date.now()
    mockLogs.push(
      { id: 'log-a', customerId: 'customer-1', content: 'C', createdAt: new Date(t + 200), author: {} },
      { id: 'log-b', customerId: 'customer-1', content: 'A', createdAt: new Date(t + 0),   author: {} },
      { id: 'log-c', customerId: 'customer-1', content: 'B', createdAt: new Date(t + 100), author: {} }
    )

    const res = await callGet('customer-1')
    expect(res.status).toBe(200)
    const logs = await res.json()

    expect(logs).toHaveLength(3)
    expect(logs[0].content).toBe('A')
    expect(logs[1].content).toBe('B')
    expect(logs[2].content).toBe('C')
  })

  // ── 8. 인증 실패 → 403 ────────────────────────────────────────────────────
  it('권한 없는 접근 → 403을 반환한다', async () => {
    const { requireConsultantOwnership } = await import('@/lib/auth-guard')
    vi.mocked(requireConsultantOwnership).mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }) as any,
    })

    const res = await callGet('customer-1')
    expect(res.status).toBe(403)
    // 로그 조회가 실행되지 않는다
    expect(mockPrisma.consultationLog.findMany).not.toHaveBeenCalled()
  })
})
