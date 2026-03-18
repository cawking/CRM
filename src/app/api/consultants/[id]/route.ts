import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'
import bcrypt from 'bcryptjs'

// PATCH /api/consultants/[id] — 조교 수정 (ADMIN only)
// 수정 가능 필드: name, email, isActive, isAssignable, password (reset)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const { id } = await params
  const body = await req.json()
  const { name, email, isActive, isAssignable, password } = body

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, name: true, email: true },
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

  // 이메일 변경
  if (typeof email === 'string' && email.trim() && email.trim().toLowerCase() !== target.email) {
    const newEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return NextResponse.json({ error: 'invalid email format' }, { status: 400 })
    }
    const existing = await prisma.user.findUnique({ where: { email: newEmail } })
    if (existing) {
      return NextResponse.json({ error: 'email already exists' }, { status: 409 })
    }
    updateData.email = newEmail
  }

  // 비밀번호 변경/초기화
  if (typeof password === 'string' && password.length >= 8) {
    updateData.password = await bcrypt.hash(password, 12)
    // mustChangePassword: caller can explicitly set false for "change" (not reset)
    updateData.mustChangePassword = typeof body.mustChangePassword === 'boolean' ? body.mustChangePassword : true
  } else if (typeof password === 'string' && password.length > 0) {
    return NextResponse.json({ error: 'password must be at least 8 characters' }, { status: 400 })
  }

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

  // 감사 로그
  const actorId = (session!.user as any).id
  if (updateData.password) {
    await logAudit(actorId, 'CONSULTANT_PASSWORD_RESET', 'consultant', id, {
      consultantName: target.name,
    })
  }
  if (updateData.email) {
    await logAudit(actorId, 'CONSULTANT_EMAIL_CHANGED', 'consultant', id, {
      consultantName: target.name,
      oldEmail: target.email,
      newEmail: updateData.email,
    })
  }
  // 기타 필드 변경
  const otherFields = Object.keys(updateData).filter(k => k !== 'password' && k !== 'mustChangePassword' && k !== 'email')
  if (otherFields.length > 0) {
    const otherData: Record<string, unknown> = {}
    for (const k of otherFields) otherData[k] = updateData[k]
    await logAudit(actorId, 'CONSULTANT_UPDATED', 'consultant', id, {
      fields: otherFields,
      ...otherData,
    })
  }

  return NextResponse.json(updated)
}
