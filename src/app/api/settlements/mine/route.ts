import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userId = user.id
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') ?? undefined
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const limit = Math.min(100, parseInt(searchParams.get('limit') ?? '20', 10))

  const where: any = { consultantId: userId }
  if (status) where.status = status

  const [data, total, summaryRaw] = await Promise.all([
    prisma.settlement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        payment: {
          select: {
            membershipMonth: true,
            paidAt: true,
            customer: { select: { name: true } },
          },
        },
      },
    }),
    prisma.settlement.count({ where }),
    prisma.settlement.groupBy({
      by: ['status'],
      where: { consultantId: userId },
      _sum: { amount: true },
    }),
  ])

  const summaryMap = Object.fromEntries(summaryRaw.map((s) => [s.status, s._sum.amount ?? 0]))

  return NextResponse.json({
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary: {
      pending: summaryMap['PENDING'] ?? 0,
      confirmed: summaryMap['CONFIRMED'] ?? 0,
      paid: summaryMap['PAID'] ?? 0,
    },
  })
}
