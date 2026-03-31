import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth-guard'
import { prisma } from '@/lib/prisma'

export async function POST() {
  const { error } = await requireAdmin()
  if (error) return error

  const result = await prisma.settlement.updateMany({
    where: {
      status: 'PENDING',
      payment: { settleAt: { lte: new Date() } },
    },
    data: { status: 'CONFIRMED' },
  })

  return NextResponse.json({ confirmed: result.count })
}
