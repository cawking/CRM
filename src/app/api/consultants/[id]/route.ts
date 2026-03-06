import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'

// PATCH /api/consultants/[id] — 조교 수정 (ADMIN only)
// 수정 가능 필드: name, isActive, isAssignable
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const { id } = await params
  const body = await req.json()
  const { name, isActive, isAssignable } = body

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  })
  if (!target) {
    return NextResponse.json({ error: 'Consultant not found' }, { status: 404 })
  }
  if (target.role !== 'CONSULTANT') {
    return NextResponse.json({ error: 'Target user is not a consultant' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {}
  if (typeof name === 'string' && name.trim()) updateData.name = name.trim()
  if (typeof isActive === 'boolean') updateData.isActive = isActive
  if (typeof isAssignable === 'boolean') updateData.isAssignable = isAssignable

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
  }

  if (isActive === false) {
    await prisma.assignment.updateMany({
      where: { consultantId: id, activeTo: null },
      data: { activeTo: new Date() },
    })
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
      createdAt: true,
      _count: {
        select: { assignments: { where: { activeTo: null } } },
      },
    },
  })

  await logAudit((session!.user as any).id, 'CONSULTANT_UPDATED', 'consultant', id, {
    fields: Object.keys(updateData),
    ...updateData,
  })

  return NextResponse.json(updated)
}
