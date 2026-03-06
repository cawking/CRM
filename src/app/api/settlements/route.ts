import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') ?? undefined
  const settleMonth = searchParams.get('settleMonth') ?? undefined
  const consultantId = searchParams.get('consultantId') ?? undefined
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10))

  const where: any = {}
  if (status) where.status = status
  if (settleMonth) where.settleMonth = settleMonth
  if (consultantId) where.consultantId = consultantId

  const [data, total, summary] = await Promise.all([
    prisma.settlement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        consultant: { select: { id: true, name: true, email: true } },
        payment: { select: { membershipMonth: true, paidAt: true } },
      },
    }),
    prisma.settlement.count({ where }),
    prisma.settlement.groupBy({
      by: ['status'],
      _sum: { amount: true },
    }),
  ])

  const summaryMap = Object.fromEntries(summary.map((s) => [s.status, s._sum.amount ?? 0]))

  return NextResponse.json({
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary: {
      totalPending: summaryMap['PENDING'] ?? 0,
      totalConfirmed: summaryMap['CONFIRMED'] ?? 0,
      totalPaid: summaryMap['PAID'] ?? 0,
    },
  })
}
