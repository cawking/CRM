import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth-guard'
import { prisma } from '@/lib/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const [{ error }, { id: consultantId }] = await Promise.all([
    requireAdmin(),
    params,
  ])
  if (error) return error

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
