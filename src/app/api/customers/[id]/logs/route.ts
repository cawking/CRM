import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireConsultantOwnership } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: customerId } = await params
  const { error } = await requireConsultantOwnership(customerId)
  if (error) return error

  const logs = await prisma.consultationLog.findMany({
    where: { customerId },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      customerId: true,
      authorId: true,
      content: true,
      source: true,
      logType: true,
      supersedesLogId: true,
      createdAt: true,
      author: { select: { id: true, name: true, role: true } },
    },
  })

  return NextResponse.json(logs)
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: customerId } = await params
  const { session, error } = await requireConsultantOwnership(customerId)
  if (error) return error

  const body = await req.json()
  const { content, supersedesLogId, logType } = body

  if (!content?.trim()) {
    return NextResponse.json({ error: 'content is required' }, { status: 400 })
  }

  const log = await prisma.consultationLog.create({
    data: {
      customerId,
      authorId: (session!.user as any).id,
      content: content.trim(),
      source: 'MANUAL',
      ...(logType ? { logType } : {}),
      ...(supersedesLogId ? { supersedesLogId } : {}),
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
    },
  })

  const actorId = (session!.user as any).id
  await logAudit(actorId, 'CONSULTATION_LOG_ADDED', 'customer', customerId, {
    logId: log.id,
    logType: logType ?? null,
    contentPreview: content.trim().substring(0, 100),
  })

  return NextResponse.json(log, { status: 201 })
}
