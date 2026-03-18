/**
 * 인증 가드 함수 단위 테스트
 *
 * 검증 항목:
 * 1. requireAuth — 세션 없음 → { session: null, error: 401 }
 * 2. requireAuth — 유효한 세션 → { session, error: null }
 * 3. requireAuth — user 없는 세션 → { session: null, error: 401 }
 * 4. requireAdmin — ADMIN 역할 → { session, error: null }
 * 5. requireAdmin — CONSULTANT 역할 → { session: null, error: 403 }
 * 6. requireAdmin — 미인증 → { session: null, error: 401 }
 * 7. requireConsultantOwnership — ADMIN → 어떤 고객이든 접근 가능 → { session, error: null }
 * 8. requireConsultantOwnership — CONSULTANT → 본인 배정 고객 → { session, error: null }
 * 9. requireConsultantOwnership — CONSULTANT → 미배정 고객 → { session: null, error: 403 }
 * 10. requireConsultantOwnership — 미인증 → { session: null, error: 401 }
 * 11. requireConsultantOwnership — 다중 배정 고객 중 활성 배정 확인
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Mock 설정 ──────────────────────────────────────────────────────────────

// next-auth mock — vi.hoisted()로 hoisting 문제 해결
const { mockGetServerSession, mockAssignmentFindFirst } = vi.hoisted(() => ({
  mockGetServerSession: vi.fn(),
  mockAssignmentFindFirst: vi.fn(),
}))

vi.mock('next-auth', () => ({
  getServerSession: mockGetServerSession,
}))

// @/lib/auth mock (authOptions 임포트용)
vi.mock('@/lib/auth', () => ({
  authOptions: {},
}))

// @/lib/prisma mock (requireConsultantOwnership에서 동적 임포트 사용)
vi.mock('@/lib/prisma', () => ({
  prisma: {
    assignment: {
      findFirst: mockAssignmentFindFirst,
    },
  },
}))

// ─── Tests ──────────────────────────────────────────────────────────────────

import { requireAuth, requireAdmin, requireConsultantOwnership } from '@/lib/auth-guard'

describe('인증 가드 함수', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServerSession.mockResolvedValue(null)
    mockAssignmentFindFirst.mockResolvedValue(null)
  })

  // ─── requireAuth 테스트 ────────────────────────────────────────────────────

  describe('requireAuth()', () => {
    it('1. 세션 없음 → { session: null, error: 401 }', async () => {
      mockGetServerSession.mockResolvedValue(null)
      const result = await requireAuth()

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(401)
    })

    it('2. 유효한 세션 → { session, error: null }', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          role: 'CONSULTANT',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      const result = await requireAuth()

      expect(result.session).toEqual(mockSession)
      expect(result.error).toBeNull()
    })

    it('3. user 없는 세션 → { session: null, error: 401 }', async () => {
      const mockSession = { user: null }
      mockGetServerSession.mockResolvedValue(mockSession)
      const result = await requireAuth()

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(401)
    })
  })

  // ─── requireAdmin 테스트 ────────────────────────────────────────────────────

  describe('requireAdmin()', () => {
    it('4. ADMIN 역할 → { session, error: null }', async () => {
      const mockSession = {
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      const result = await requireAdmin()

      expect(result.session).toEqual(mockSession)
      expect(result.error).toBeNull()
    })

    it('5. CONSULTANT 역할 → { session: null, error: 403 }', async () => {
      const mockSession = {
        user: {
          id: 'consultant-1',
          email: 'consultant@example.com',
          role: 'CONSULTANT',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      const result = await requireAdmin()

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(403)
    })

    it('6. 미인증 → { session: null, error: 401 }', async () => {
      mockGetServerSession.mockResolvedValue(null)
      const result = await requireAdmin()

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(401)
    })
  })

  // ─── requireConsultantOwnership 테스트 ────────────────────────────────────

  describe('requireConsultantOwnership(customerId)', () => {
    it('7. ADMIN → 어떤 고객이든 접근 가능 → { session, error: null }', async () => {
      const mockSession = {
        user: {
          id: 'admin-1',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      const result = await requireConsultantOwnership('customer-999')

      expect(result.session).toEqual(mockSession)
      expect(result.error).toBeNull()
      // Prisma 호출 안 됨 (ADMIN은 즉시 반환)
      expect(mockAssignmentFindFirst).not.toHaveBeenCalled()
    })

    it('8. CONSULTANT → 본인 배정 고객 → { session, error: null }', async () => {
      const mockSession = {
        user: {
          id: 'consultant-1',
          email: 'consultant@example.com',
          role: 'CONSULTANT',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      mockAssignmentFindFirst.mockResolvedValue({
        id: 'assignment-1',
        customerId: 'customer-1',
        consultantId: 'consultant-1',
        activeTo: null,
      })

      const result = await requireConsultantOwnership('customer-1')

      expect(result.session).toEqual(mockSession)
      expect(result.error).toBeNull()
      expect(mockAssignmentFindFirst).toHaveBeenCalledWith({
        where: {
          customerId: 'customer-1',
          consultantId: 'consultant-1',
          activeTo: null,
        },
      })
    })

    it('9. CONSULTANT → 미배정 고객 → { session: null, error: 403 }', async () => {
      const mockSession = {
        user: {
          id: 'consultant-1',
          email: 'consultant@example.com',
          role: 'CONSULTANT',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      mockAssignmentFindFirst.mockResolvedValue(null)

      const result = await requireConsultantOwnership('customer-unknown')

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(403)
      expect(mockAssignmentFindFirst).toHaveBeenCalledWith({
        where: {
          customerId: 'customer-unknown',
          consultantId: 'consultant-1',
          activeTo: null,
        },
      })
    })

    it('10. 미인증 → { session: null, error: 401 }', async () => {
      mockGetServerSession.mockResolvedValue(null)
      const result = await requireConsultantOwnership('customer-1')

      expect(result.session).toBeNull()
      expect(result.error).toBeDefined()
      expect(result.error?.status).toBe(401)
      // Prisma 호출 안 됨 (미인증이면 early return)
      expect(mockAssignmentFindFirst).not.toHaveBeenCalled()
    })

    it('11. 다중 배정 고객 중 활성 배정 확인', async () => {
      const mockSession = {
        user: {
          id: 'consultant-2',
          email: 'consultant2@example.com',
          role: 'CONSULTANT',
        },
      }
      mockGetServerSession.mockResolvedValue(mockSession)
      // 활성 배정 (activeTo: null)만 반환
      mockAssignmentFindFirst.mockResolvedValue({
        id: 'assignment-active',
        customerId: 'customer-multi',
        consultantId: 'consultant-2',
        activeTo: null,
      })

      const result = await requireConsultantOwnership('customer-multi')

      expect(result.session).toEqual(mockSession)
      expect(result.error).toBeNull()
      // activeTo: null 필터 확인 (과거 배정은 제외)
      expect(mockAssignmentFindFirst).toHaveBeenCalledWith({
        where: {
          customerId: 'customer-multi',
          consultantId: 'consultant-2',
          activeTo: null,
        },
      })
    })
  })
})
