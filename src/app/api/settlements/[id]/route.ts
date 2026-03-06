import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  const { status } = body

  if (!['CONFIRMED', 'PAID'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const settlement = await prisma.settlement.findUnique({
    where: { id },
    include: { payment: { select: { settleAt: true } } },
  })
  if (!settlement) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (status === 'CONFIRMED') {
    if (settlement.status !== 'PENDING') {
      return NextResponse.json({ error: 'Can only confirm PENDING settlements' }, { status: 400 })
    }
  }

  if (status === 'PAID') {
    if (settlement.status !== 'CONFIRMED') {
      return NextResponse.json({ error: 'Can only pay CONFIRMED settlements' }, { status: 400 })
    }
  }

  const updated = await prisma.settlement.update({
    where: { id },
    data: {
      status,
      ...(status === 'PAID' ? { paidAt: new Date() } : {}),
    },
  })

  return NextResponse.json(updated)
}
