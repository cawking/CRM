import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const [session, { id: customerId }] = await Promise.all([
    getServerSession(authOptions),
    params,
  ])
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const auditLogs = await prisma.auditLog.findMany({
    where: { targetType: 'CUSTOMER', targetId: customerId, action: 'CUSTOMER_UPDATED' },
    include: { actor: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  const memoHistory = auditLogs
    .filter((log) => {
      const meta = log.meta as any
      return meta?.changes?.consultMemo !== undefined
    })
    .map((log) => {
      const meta = log.meta as any
      return {
        to: meta.changes.consultMemo.to as string | null,
        from: meta.changes.consultMemo.from as string | null,
        createdAt: log.createdAt.toISOString(),
        actorName: log.actor?.name ?? '알 수 없음',
      }
    })

  return NextResponse.json(memoHistory)
}
