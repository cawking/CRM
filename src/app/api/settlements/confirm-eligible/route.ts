import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST() {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await prisma.settlement.updateMany({
    where: {
      status: 'PENDING',
      payment: { settleAt: { lte: new Date() } },
    },
    data: { status: 'CONFIRMED' },
  })

  return NextResponse.json({ confirmed: result.count })
}
