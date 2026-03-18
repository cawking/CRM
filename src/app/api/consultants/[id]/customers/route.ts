import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const [session, { id: consultantId }] = await Promise.all([
    getServerSession(authOptions),
    params,
  ])
  const user = session?.user as any
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const assignments = await prisma.assignment.findMany({
    where: { consultantId, activeTo: null },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const customers = assignments
    .map((a) => a.customer)
    .filter((c): c is NonNullable<typeof c> => c != null)

  return NextResponse.json(customers)
}
