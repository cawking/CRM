import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const customerId = (await params).id
  const body = await req.json()
  const { consultantId } = body

  if (!consultantId) {
    return NextResponse.json({ error: 'consultantId is required' }, { status: 400 })
  }

  const consultant = await prisma.user.findUnique({
    where: { id: consultantId },
    select: { id: true, isActive: true, role: true },
  })
  if (!consultant || !consultant.isActive) {
    return NextResponse.json({ error: 'Consultant not found or inactive' }, { status: 404 })
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true },
  })
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  }

  const assignment = await prisma.$transaction(async (tx) => {
    await tx.assignment.updateMany({
      where: { customerId, activeTo: null },
      data: { activeTo: new Date() },
    })

    const newAssignment = await tx.assignment.create({
      data: {
        customerId,
        consultantId,
        reason: 'MANUAL_OVERRIDE',
        assignedByUserId: (session!.user as any).id,
      },
    })

    await tx.customer.update({
      where: { id: customerId },
      data: { status: 'ACTIVE' },
    })

    return newAssignment
  })

  await logAudit((session!.user as any).id, 'CUSTOMER_ASSIGNED', 'customer', customerId, {
    consultantId,
    reason: 'MANUAL_OVERRIDE',
  })

  return NextResponse.json(assignment)
}
