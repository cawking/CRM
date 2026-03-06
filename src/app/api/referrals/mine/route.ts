import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const userId = user.id
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  const referral = await prisma.referral.upsert({
    where: { consultantId: userId },
    update: {},
    create: { consultantId: userId },
    include: { _count: { select: { payments: true } } },
  })

  const [earned, pending] = await Promise.all([
    prisma.settlement.aggregate({
      where: { consultantId: userId, status: { in: ['CONFIRMED', 'PAID'] } },
      _sum: { amount: true },
    }),
    prisma.settlement.aggregate({
      where: { consultantId: userId, status: 'PENDING' },
      _sum: { amount: true },
    }),
  ])

  return NextResponse.json({
    id: referral.id,
    code: referral.code,
    referralUrl: `${baseUrl}/ref/${referral.code}`,
    totalReferrals: referral._count.payments,
    totalEarned: earned._sum.amount ?? 0,
    pendingAmount: pending._sum.amount ?? 0,
  })
}
