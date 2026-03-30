/**
 * CSV 내보내기 API 단위테스트
 *
 * 검증 항목:
 * 1. Content-Type 및 BOM 확인
 * 2. 헤더행 구성
 * 3. ADMIN/CONSULTANT별 컬럼 차이 (관리자 메모)
 * 4. CSV 이스케이프 (쉼표, 따옴표)
 * 5. 필터 파라미터 (status, callStatus, q)
 * 6. CONSULTANT는 본인 배정 고객만
 * 7. 비인증 접근
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockCustomers = [
  {
    id: 'cust-1',
    name: '홍길동',
    phone: '01012345678',
    email: 'hong@test.com',
    status: 'ACTIVE',
    callStatus: '성공(3분 이상)',
    seminarPaid: true,
    seminarDate: new Date('2026-04-01'),
    attendanceConfirmed: false,
    tradingItem: '국내주식,해외주식',
    futuresExperience: '1년 미만',
    seed: '1000만원',
    investmentStyle: '공격투자형',
    consultMemo: '상담 메모 내용',
    adminMemo: '관리자만 볼 수 있는 메모',
    createdAt: new Date('2026-03-01'),
    assignments: [{ consultant: { name: '김조교' } }],
  },
  {
    id: 'cust-2',
    name: '김,철수',
    phone: '01098765432',
    email: null,
    status: 'PENDING',
    callStatus: null,
    seminarPaid: false,
    seminarDate: null,
    attendanceConfirmed: true,
    tradingItem: null,
    futuresExperience: null,
    seed: null,
    investmentStyle: null,
    consultMemo: '메모에 "따옴표" 포함',
    adminMemo: null,
    createdAt: new Date('2026-03-15'),
    assignments: [],
  },
]

const mockPrisma = {
  customer: {
    findMany: vi.fn(() => Promise.resolve(mockCustomers)),
  },
}

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

// ─── auth-guard mock ──────────────────────────────────────────────────────────

const mockAdminSession = {
  user: { id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'ADMIN' },
}

const mockConsultantSession = {
  user: { id: 'consultant-1', name: 'Consultant', email: 'consultant@test.com', role: 'CONSULTANT' },
}

vi.mock('@/lib/auth-guard', () => ({
  requireAuth: vi.fn(() =>
    Promise.resolve({ session: mockAdminSession, error: null })
  ),
  requireAdmin: vi.fn(),
  requireConsultantOwnership: vi.fn(),
}))

// ─── Route handler helper ────────────────────────────────────────────────────

async function callGet(queryString = '') {
  const { GET } = await import('@/app/api/customers/export/route')
  const url = new URL(`http://localhost/api/customers/export${queryString}`)
  const req = new Request(url)
  // NextRequest는 nextUrl 속성이 필요 — URL 객체로 패치
  ;(req as any).nextUrl = url
  return GET(req as any)
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('CSV 내보내기 API (GET /api/customers/export)', () => {
  beforeEach(async () => {
    vi.clearAllMocks()

    const { requireAuth } = await import('@/lib/auth-guard')
    vi.mocked(requireAuth).mockResolvedValue({
      session: mockAdminSession,
      error: null,
    } as any)

    mockPrisma.customer.findMany.mockResolvedValue(mockCustomers)
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 1. 응답 형식
  // ──────────────────────────────────────────────────────────────────────────

  describe('응답 형식', () => {
    it('Content-Type이 text/csv; charset=utf-8이다', async () => {
      const res = await callGet()

      expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8')
    })

    it('Content-Disposition에 파일명이 포함된다', async () => {
      const res = await callGet()

      const disposition = res.headers.get('Content-Disposition')
      expect(disposition).toContain('attachment')
      expect(disposition).toContain('customers_')
      expect(disposition).toContain('.csv')
    })

    it('BOM(\\uFEFF)이 CSV 본문에 포함된다', async () => {
      const res = await callGet()
      // arrayBuffer로 읽어서 원시 바이트 확인 (text()는 BOM을 자동 제거할 수 있음)
      const buf = await res.arrayBuffer()
      const bytes = new Uint8Array(buf)
      // UTF-8 BOM: EF BB BF
      expect(bytes[0]).toBe(0xEF)
      expect(bytes[1]).toBe(0xBB)
      expect(bytes[2]).toBe(0xBF)
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 2. 헤더행
  // ──────────────────────────────────────────────────────────────────────────

  describe('헤더행 구성', () => {
    it('ADMIN은 관리자 메모 컬럼을 포함한다', async () => {
      const res = await callGet()
      const text = await res.text()
      const headerLine = text.replace('\uFEFF', '').split('\n')[0]

      expect(headerLine).toContain('관리자 메모')
      expect(headerLine).toContain('고객명')
      expect(headerLine).toContain('담당조교')
      expect(headerLine).toContain('등록일')
    })

    it('CONSULTANT는 관리자 메모 컬럼을 포함하지 않는다', async () => {
      const { requireAuth } = await import('@/lib/auth-guard')
      vi.mocked(requireAuth).mockResolvedValue({
        session: mockConsultantSession,
        error: null,
      } as any)

      const res = await callGet()
      const text = await res.text()
      const headerLine = text.replace('\uFEFF', '').split('\n')[0]

      expect(headerLine).not.toContain('관리자 메모')
      expect(headerLine).toContain('고객명')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 3. 데이터 행
  // ──────────────────────────────────────────────────────────────────────────

  describe('데이터 행', () => {
    it('고객 데이터가 CSV 행으로 출력된다', async () => {
      const res = await callGet()
      const text = await res.text()
      const lines = text.replace('\uFEFF', '').split('\n')

      // 헤더 1행 + 데이터 2행 = 3행
      expect(lines.length).toBe(3)
      expect(lines[1]).toContain('홍길동')
    })

    it('seminarPaid boolean → Y/N 변환', async () => {
      const res = await callGet()
      const text = await res.text()
      const lines = text.replace('\uFEFF', '').split('\n')

      // 첫 번째 고객 seminarPaid=true → Y
      expect(lines[1]).toContain(',Y,')
      // 두 번째 고객 seminarPaid=false → N
      expect(lines[2]).toContain(',N,')
    })

    it('담당조교명이 포함된다', async () => {
      const res = await callGet()
      const text = await res.text()
      const lines = text.replace('\uFEFF', '').split('\n')

      expect(lines[1]).toContain('김조교')
    })

    it('null 값은 빈 문자열로 출력된다', async () => {
      const res = await callGet()
      const text = await res.text()
      const lines = text.replace('\uFEFF', '').split('\n')

      // 두 번째 고객의 email은 null → 빈 문자열
      // 연락처, 빈이메일, 상태 순서
      expect(lines[2]).toContain('01098765432,,PENDING')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 4. CSV 이스케이프
  // ──────────────────────────────────────────────────────────────────────────

  describe('CSV 이스케이프', () => {
    it('쉼표 포함 값은 따옴표로 감싼다', async () => {
      const res = await callGet()
      const text = await res.text()

      // 이름에 쉼표 포함: 김,철수 → "김,철수"
      expect(text).toContain('"김,철수"')
    })

    it('따옴표 포함 값은 이중 따옴표로 이스케이프한다', async () => {
      const res = await callGet()
      const text = await res.text()

      // consultMemo에 따옴표 포함: 메모에 "따옴표" 포함 → "메모에 ""따옴표"" 포함"
      expect(text).toContain('""따옴표""')
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 5. 필터 파라미터
  // ──────────────────────────────────────────────────────────────────────────

  describe('필터 파라미터', () => {
    it('status 필터가 Prisma where 조건에 전달된다', async () => {
      await callGet('?status=ACTIVE')

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.status).toBe('ACTIVE')
    })

    it('callStatus 필터가 Prisma where 조건에 전달된다', async () => {
      await callGet('?callStatus=부재')

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.callStatus).toBe('부재')
    })

    it('callStatus=__none__이면 null 필터링', async () => {
      await callGet('?callStatus=__none__')

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.callStatus).toBeNull()
    })

    it('q 검색어가 OR 조건으로 전달된다', async () => {
      await callGet('?q=홍길동')

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.OR).toBeDefined()
      expect(findManyCall.where.OR.length).toBeGreaterThan(0)
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 6. 권한별 데이터 범위
  // ──────────────────────────────────────────────────────────────────────────

  describe('권한별 데이터 범위', () => {
    it('CONSULTANT는 본인 배정 고객만 내보내기 (assignments 필터)', async () => {
      const { requireAuth } = await import('@/lib/auth-guard')
      vi.mocked(requireAuth).mockResolvedValue({
        session: mockConsultantSession,
        error: null,
      } as any)

      await callGet()

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.assignments).toEqual({
        some: {
          consultantId: 'consultant-1',
          activeTo: null,
        },
      })
    })

    it('ADMIN은 assignments 필터 없이 전체 고객', async () => {
      await callGet()

      const findManyCall = mockPrisma.customer.findMany.mock.calls[0][0]
      expect(findManyCall.where.assignments).toBeUndefined()
    })
  })

  // ──────────────────────────────────────────────────────────────────────────
  // 7. 인증
  // ──────────────────────────────────────────────────────────────────────────

  describe('인증', () => {
    it('비인증 접근 → 401', async () => {
      const { requireAuth } = await import('@/lib/auth-guard')
      const errorResponse = new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      vi.mocked(requireAuth).mockResolvedValue({
        session: null,
        error: errorResponse,
      } as any)

      const res = await callGet()

      expect(res.status).toBe(401)
    })
  })
})
