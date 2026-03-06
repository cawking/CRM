import { AuditAction, Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export async function logAudit(
  actorId: string,
  action: AuditAction,
  targetType: string,
  targetId: string,
  meta?: Record<string, unknown>
): Promise<void> {
  await prisma.auditLog.create({
    data: { actorId, action, targetType, targetId, meta: (meta ?? {}) as Prisma.InputJsonValue },
  })
}
