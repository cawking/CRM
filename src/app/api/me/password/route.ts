import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-guard'
import { validatePassword } from '@/lib/password'

export async function PATCH(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error

  const userId = (session.user as any).id
  const body = await req.json().catch(() => null)

  if (!body?.currentPassword || !body?.newPassword) {
    return NextResponse.json(
      { error: 'currentPassword and newPassword are required' },
      { status: 400 }
    )
  }

  const pwResult = validatePassword(body.newPassword, 'ko')
  if (!pwResult.valid) {
    return NextResponse.json({ error: pwResult.error }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  })

  if (!user?.password) {
    return NextResponse.json({ error: '사용자를 찾을 수 없습니다' }, { status: 404 })
  }

  const valid = await bcrypt.compare(body.currentPassword, user.password)
  if (!valid) {
    return NextResponse.json({ error: '현재 비밀번호가 일치하지 않습니다' }, { status: 400 })
  }

  const hashed = await bcrypt.hash(body.newPassword, 12)
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed, mustChangePassword: false },
  })

  return NextResponse.json({ ok: true })
}
