import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin, requireAuth } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'
import bcrypt from 'bcryptjs'

// PATCH /api/consultants/[id] — 조교 수정 (ADMIN 또는 본인)
// 수정 가능 필드: name, email, isActive, isAssignable, password (reset), phone, bankName, bankAccount
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error: authError } = await requireAuth()
  if (authError) return authError

  const { id } = await params
  const user = session!.user as any
  const isAdmin = user.role === 'ADMIN'
  const isSelf = user.id === id

  // 권한 체크: 관리자이거나 본인만 수정 가능
  if (!isAdmin && !isSelf) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const body = await req.json()
  const { name, email, isActive, isAssignable, password, phone, bankName, bankAccount } = body

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, name: true, email: true, phone: true, bankName: true, bankAccount: true },
  })
  if (!target) {
    return NextResponse.json({ error: 'Consultant not found' }, { status: 404 })
  }
  if (target.role !== 'CONSULTANT') {
    return NextResponse.json({ error: 'Target user is not a consultant' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = {}

  // 관리자만 수정 가능한 필드
  if (isAdmin) {
    if (typeof name === 'string' && name.trim()) updateData.name = name.trim()
    if (typeof isActive === 'boolean') updateData.isActive = isActive
    if (typeof isAssignable === 'boolean') updateData.isAssignable = isAssignable
  }

  // 본인 또는 관리자가 수정 가능한 필드
  if (isSelf || isAdmin) {
    // 휴대전화 변경
    if (typeof phone === 'string' && phone.trim()) {
      const cleanPhone = phone.replace(/[-\s]/g, '')
      if (!/^(010|011|016|017|018|019)\d{7,8}$/.test(cleanPhone)) {
        return NextResponse.json({ error: 'invalid phone format' }, { status: 400 })
      }
      updateData.phone = cleanPhone
    }

    // 은행 정보 변경 (은행명에 숫자 불허)
    if (typeof bankName === 'string') {
      const cleanBankName = bankName.trim().replace(/[0-9]/g, '')
      updateData.bankName = cleanBankName || null
    }
    if (typeof bankAccount === 'string') updateData.bankAccount = bankAccount.trim() || null
  }

  // 이메일 변경 (관리자만)
  if (isAdmin && typeof email === 'string' && email.trim() && email.trim().toLowerCase() !== target.email) {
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

  // 비밀번호 변경/초기화 (관리자만)
  if (isAdmin && typeof password === 'string' && password.length >= 8) {
    updateData.password = await bcrypt.hash(password, 12)
    // mustChangePassword: caller can explicitly set false for "change" (not reset)
    updateData.mustChangePassword = typeof body.mustChangePassword === 'boolean' ? body.mustChangePassword : true
  } else if (isAdmin && typeof password === 'string' && password.length > 0) {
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
      phone: true,
      bankName: true,
      bankAccount: true,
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
  const actorId = user.id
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
  if (updateData.phone && updateData.phone !== target.phone) {
    await logAudit(actorId, 'CONSULTANT_PHONE_CHANGED', 'consultant', id, {
      consultantName: target.name,
      oldPhone: target.phone,
      newPhone: updateData.phone,
    })
  }
  if ((updateData.bankName !== undefined && updateData.bankName !== target.bankName) ||
      (updateData.bankAccount !== undefined && updateData.bankAccount !== target.bankAccount)) {
    await logAudit(actorId, 'CONSULTANT_BANK_CHANGED', 'consultant', id, {
      consultantName: target.name,
      oldBankName: target.bankName,
      newBankName: updateData.bankName,
      oldBankAccount: target.bankAccount,
      newBankAccount: updateData.bankAccount,
    })
  }
  // 기타 필드 변경
  const excludeFields = ['password', 'mustChangePassword', 'email', 'phone', 'bankName', 'bankAccount']
  const otherFields = Object.keys(updateData).filter(k => !excludeFields.includes(k))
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
