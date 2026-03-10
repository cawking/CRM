import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'
import { Role } from '@prisma/client'

export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const user = session!.user as any
  const body = await req.json().catch(() => ({}))
  const { name, phone, email, consultantId, seminarPaid } = body

  if (!name || typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: '이름은 필수입니다.' }, { status: 400 })
  }

  const customer = await prisma.customer.create({
    data: {
      name: name.trim(),
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      seminarPaid: seminarPaid === true,
      provider: 'manual',
      externalCustomerId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: consultantId ? 'ACTIVE' : 'PENDING',
    },
  })

  // 담당조교 배정
  if (consultantId) {
    await prisma.assignment.create({
      data: {
        customerId: customer.id,
        consultantId,
        reason: 'MANUAL_OVERRIDE',
      },
    })
  }

  await logAudit(user.id, 'CUSTOMER_CREATED', 'Customer', customer.id, { name: customer.name, source: 'manual' })

  return NextResponse.json(customer, { status: 201 })
}

export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error

  const user = session!.user as any
  const url = req.nextUrl
  const page = parseInt(url.searchParams.get('page') ?? '1', 10)
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 100)
  const status = url.searchParams.get('status') ?? undefined
  const callStatus = url.searchParams.get('callStatus') ?? undefined
  const q = url.searchParams.get('q')?.trim() ?? undefined
  const skip = (page - 1) * limit

  const where: any = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(callStatus === '__none__'
      ? { callStatus: null }
      : callStatus ? { callStatus } : {}),
  }

  const isAdmin = user.role === 'ADMIN'

  // 전체 필드 검색
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { consultMemo: { contains: q, mode: 'insensitive' } },
      ...(isAdmin ? [{ adminMemo: { contains: q, mode: 'insensitive' } }] : []),
      { discordNickname: { contains: q, mode: 'insensitive' } },
      { cafeNickname: { contains: q, mode: 'insensitive' } },
      { linkcellId: { contains: q, mode: 'insensitive' } },
      { exchangeEmail: { contains: q, mode: 'insensitive' } },
      { note: { contains: q, mode: 'insensitive' } },
      { remarks: { contains: q, mode: 'insensitive' } },
      { currentConcern: { contains: q, mode: 'insensitive' } },
      { acquisitionChannel: { contains: q, mode: 'insensitive' } },
    ]
  }

  // CONSULTANT는 본인 배정 고객만
  if (user.role === 'CONSULTANT') {
    where.assignments = {
      some: {
        consultantId: user.id,
        activeTo: null,
      },
    }
  }

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        assignments: {
          where: { activeTo: null },
          include: {
            consultant: { select: { id: true, name: true, email: true } },
          },
          take: 1,
        },
      },
    }),
    prisma.customer.count({ where }),
  ])

  // 조교에게 adminMemo 숨김
  const data = isAdmin ? customers : customers.map((c) => ({ ...c, adminMemo: null }))

  return NextResponse.json({
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}
