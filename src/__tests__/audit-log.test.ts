/**
 * Task 10: 감사 로그 단위 테스트
 *
 * 검증 항목:
 * 1. logAudit — AuditLog 레코드 생성
 * 2. logAudit — meta 없이 호출 가능 (기본 빈 객체)
 * 3. logAudit — actorId, action, targetType, targetId 정확히 저장
 * 4. logAudit — meta 정보 정확히 저장
 * 5. logAudit — 여러 번 호출 시 각각 독립 레코드 생성
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AuditAction } from '@prisma/client'

// ─── Prisma mock ──────────────────────────────────────────────────────────────

const mockAuditLogs: any[] = []

vi.mock('@/lib/prisma', () => {
  return {
    prisma: {
      auditLog: {
        create: vi.fn(({ data }: any) => {
          const log = {
            id: `audit-${Date.now()}`,
            actorId: data.actorId,
            action: data.action,
            targetType: data.targetType,
            targetId: data.targetId,
            meta: data.meta ?? {},
            createdAt: new Date(),
          }
          mockAuditLogs.push(log)
          return Promise.resolve(log)
        }),
        findMany: vi.fn(() => Promise.resolve([...mockAuditLogs])),
        count: vi.fn(() => Promise.resolve(mockAuditLogs.length)),
      },
    },
  }
})

// ─── Tests ────────────────────────────────────────────────────────────────────

import { logAudit } from '@/lib/audit'
import { prisma } from '@/lib/prisma'

const mockCreate = vi.mocked(prisma.auditLog.create)

describe('logAudit helper', () => {
  beforeEach(() => {
    mockAuditLogs.length = 0
    vi.clearAllMocks()
  })

  it('1. AuditLog 레코드가 생성된다', async () => {
    await logAudit('actor-1', AuditAction.CUSTOMER_STATUS_CHANGED, 'customer', 'cust-1')
    expect(mockCreate).toHaveBeenCalledTimes(1)
  })

  it('2. meta 없이 호출 시 빈 객체로 저장된다', async () => {
    await logAudit('actor-1', AuditAction.CUSTOMER_DELETED, 'customer', 'cust-2')
    const call = mockCreate.mock.calls[0][0]
    expect(call.data.meta).toEqual({})
  })

  it('3. actorId, action, targetType, targetId 정확히 저장', async () => {
    await logAudit('actor-42', AuditAction.CONSULTANT_CREATED, 'consultant', 'consult-99')
    const call = mockCreate.mock.calls[0][0]
    expect(call.data.actorId).toBe('actor-42')
    expect(call.data.action).toBe(AuditAction.CONSULTANT_CREATED)
    expect(call.data.targetType).toBe('consultant')
    expect(call.data.targetId).toBe('consult-99')
  })

  it('4. meta 정보가 정확히 저장된다', async () => {
    const meta = { oldStatus: 'PENDING', newStatus: 'ACTIVE' }
    await logAudit('actor-1', AuditAction.CUSTOMER_STATUS_CHANGED, 'customer', 'cust-3', meta)
    const call = mockCreate.mock.calls[0][0]
    expect(call.data.meta).toEqual(meta)
  })

  it('5. 여러 번 호출 시 각각 독립 레코드 생성', async () => {
    await logAudit('actor-1', AuditAction.CUSTOMER_STATUS_CHANGED, 'customer', 'cust-1')
    await logAudit('actor-1', AuditAction.CUSTOMER_DELETED, 'customer', 'cust-2')
    await logAudit('actor-1', AuditAction.CONSULTANT_UPDATED, 'consultant', 'consult-1')
    expect(mockCreate).toHaveBeenCalledTimes(3)
    expect(mockAuditLogs).toHaveLength(3)
    expect(mockAuditLogs[0].action).toBe(AuditAction.CUSTOMER_STATUS_CHANGED)
    expect(mockAuditLogs[1].action).toBe(AuditAction.CUSTOMER_DELETED)
    expect(mockAuditLogs[2].action).toBe(AuditAction.CONSULTANT_UPDATED)
  })
})
