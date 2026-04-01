import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, requireAdmin } from '@/lib/auth-guard'
import { logAudit } from '@/lib/audit'
import { sanitizeText, validateEmail, validatePhoneNumber } from '@/lib/sanitization'
import { apiLimiter, getClientIp, rateLimitResponse } from '@/lib/rate-limit'
import { Role } from '@prisma/client'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = apiLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  const { session, error } = await requireAdmin()
  if (error) return error

  const user = session!.user as any

  // JSON 파싱 에러 처리
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
  }

  const { name, phone, email, consultantId, seminarPaid } = body

  // 입력값 검증
  if (!name || typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: '이름은 필수입니다.' }, { status: 400 })
  }

  if (name.trim().length < 2 || name.trim().length > 50) {
    return NextResponse.json({ error: '이름은 2자 이상 50자 이내여야 합니다.' }, { status: 400 })
  }

  if (phone && !validatePhoneNumber(phone)) {
    return NextResponse.json({ error: '올바른 전화번호 형식이 아닙니다.' }, { status: 400 })
  }

  if (email && !validateEmail(email)) {
    return NextResponse.json({ error: '올바른 이메일 형식이 아닙니다.' }, { status: 400 })
  }

  // 입력값 sanitization
  const sanitizedData = {
    name: sanitizeText(name, 50),
    phone: phone ? sanitizeText(phone, 20) : null,
    email: email ? sanitizeText(email, 100) : null,
    seminarPaid: seminarPaid === true,
    provider: 'manual',
    externalCustomerId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: consultantId ? 'ACTIVE' : 'PENDING',
  }

  try {
    const customer = await prisma.customer.create({
      data: sanitizedData,
    })

    // 담당조교 배정
    if (consultantId) {
      // 조교 ID 검증
      const consultant = await prisma.user.findFirst({
        where: { id: consultantId, role: 'CONSULTANT' }
      })

      if (!consultant) {
        await prisma.customer.delete({ where: { id: customer.id } })
        return NextResponse.json({ error: '유효하지 않은 조교입니다.' }, { status: 400 })
      }

      await prisma.assignment.create({
        data: {
          customerId: customer.id,
          consultantId,
          reason: 'MANUAL_OVERRIDE',
        },
      })
    }

    await logAudit(user.id, 'CUSTOMER_CREATED', 'customer', customer.id, { name: customer.name, source: 'manual' })

    return NextResponse.json(customer, { status: 201 })
  } catch (err) {
    console.error('Customer creation error:', err)
    return NextResponse.json({ error: '고객 생성 중 오류가 발생했습니다.' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error

  const user = session!.user as any
  const url = req.nextUrl

  // 페이지네이션 파라미터 검증
  const rawPage = url.searchParams.get('page') ?? '1'
  const rawLimit = url.searchParams.get('limit') ?? '20'

  const page = Math.max(1, parseInt(rawPage, 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(rawLimit, 10) || 20))

  // 검색 파라미터 sanitization
  const status = sanitizeText(url.searchParams.get('status') ?? '', 50) || undefined
  const callStatus = sanitizeText(url.searchParams.get('callStatus') ?? '', 50) || undefined
  const q = sanitizeText(url.searchParams.get('q') ?? '', 100).trim() || undefined

  const skip = (page - 1) * limit

  const where: any = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(callStatus === '__none__'
      ? { callStatus: null }
      : callStatus ? { callStatus } : {}),
  }

  const isAdmin = user.role === 'ADMIN'

  // 검색: 인덱스가 있는 핵심 필드만 OR 검색 (name, phone, email + 보조 필드)
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { note: { contains: q, mode: 'insensitive' } },
      ...(isAdmin ? [{ adminMemo: { contains: q, mode: 'insensitive' } }] : []),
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
