import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'
import bcrypt from 'bcryptjs'

// GET /api/consultants — 조교 전체 목록 (ADMIN only)
export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error

  const consultants = await prisma.user.findMany({
    where: { role: 'CONSULTANT' },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
      createdAt: true,
      _count: {
        select: {
          assignments: { where: { activeTo: null } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(consultants)
}

// POST /api/consultants — 조교 생성 (ADMIN only)
export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const body = await req.json()
  const { name, email, password } = body

  if (!name?.trim()) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 })
  }
  if (!email?.trim()) {
    return NextResponse.json({ error: 'email is required' }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return NextResponse.json({ error: 'invalid email format' }, { status: 400 })
  }
  if (!password || password.length < 8) {
    return NextResponse.json(
      { error: 'password must be at least 8 characters' },
      { status: 400 }
    )
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return NextResponse.json({ error: 'email already exists' }, { status: 409 })
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  const consultant = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: 'CONSULTANT',
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
      createdAt: true,
    },
  })

  await logAudit((session!.user as any).id, 'CONSULTANT_CREATED', 'consultant', consultant.id, {
    name: consultant.name,
    email: consultant.email,
  })

  return NextResponse.json(consultant, { status: 201 })
}
