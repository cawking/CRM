import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin, requireAuth, requireConsultantOwnership } from '@/lib/auth-guard'
import { CustomerStatus, MembershipStatus } from '@prisma/client'
import { logAudit } from '@/lib/audit'
import { apiLimiter, getClientIp, rateLimitResponse } from '@/lib/rate-limit'

const VALID_STATUSES = Object.values(CustomerStatus)
const VALID_MEMBERSHIP_STATUSES = Object.values(MembershipStatus)

const ALLOWED_FIELDS = [
  'name', 'phone', 'email', 'status', 'version',
  'seminarPaid', 'callStatus', 'seminarDate', 'seminarSmsSent', 'attendanceConfirmed',
  'consultMemo', 'adminMemo', 'suggestion',
  'tradingItem', 'futuresExperience', 'seed', 'investmentStyle',
  'exchangeEmail', 'exchangeJoined', 'depositStatus',
  'alumniJoined', 'discordNickname', 'discordAuthorized',
  'cafeNickname', 'cafeUpgraded', 'linkcellId', 'lectureAccess',
  'clubAssigned', 'note', 'remarks', 'marketingConsent', 'utmSource',
  'currentConcern', 'investmentIndicator', 'age',
  'consultAvailDate', 'consultAvailTime', 'consultAvailSlot',
  'consultNote', 'acquisitionChannel', 'investPeriod',
  'termsConsent', 'privacyConsent',
  'membershipStatus', 'membershipStartDate', 'membershipExpireDate',
] as const

const ADMIN_ONLY_FIELDS = new Set([
  'adminMemo', 'status', 'exchangeJoined', 'depositStatus',
  'alumniJoined', 'clubAssigned', 'discordAuthorized', 'cafeUpgraded',
  'lectureAccess', 'marketingConsent', 'utmSource', 'name', 'phone', 'email', 'version',
  'termsConsent', 'privacyConsent',
  'membershipStatus', 'membershipStartDate', 'membershipExpireDate',
])

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req)
  const limit = apiLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  const customerId = (await params).id

  // CONSULTANT도 수정 가능 (본인 배정 고객 한정)
  const { session, error } = await requireConsultantOwnership(customerId)
  if (error) return error

  const user = session!.user as any
  const isAdmin = user.role === 'ADMIN'
  const body = await req.json().catch(() => null)

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
  })

  if (!customer || customer.deletedAt) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  }

  // 허용 필드만 추출, CONSULTANT는 admin-only 필드 제외
  const data: Record<string, any> = {}
  for (const field of ALLOWED_FIELDS) {
    if (!(field in body)) continue
    if (!isAdmin && ADMIN_ONLY_FIELDS.has(field)) continue

    let value = body[field]

    // 이메일 형식 검증
    if ((field === 'email' || field === 'exchangeEmail') && value && typeof value === 'string') {
      const trimmed = value.trim()
      if (!trimmed) { value = null }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) continue
    }

    // 타입 변환
    if (field === 'status') {
      if (!VALID_STATUSES.includes(value)) continue
    } else if (field === 'seminarPaid' || field === 'seminarSmsSent' || field === 'attendanceConfirmed') {
      value = value === true || value === 'true' || value === 'TRUE'
    } else if (field === 'age') {
      value = value != null ? parseInt(value, 10) || null : null
      if (value != null && (value < 1 || value > 99)) value = null
    } else if (field === 'seminarDate' || field === 'membershipStartDate' || field === 'membershipExpireDate') {
      value = value ? new Date(value) : null
    } else if (field === 'membershipStatus') {
      if (value && !VALID_MEMBERSHIP_STATUSES.includes(value)) continue
      value = value || null
    }

    data[field] = value
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
  }

  // 변경 사항 추적 (이전값 vs 새 값)
  const changes: Record<string, { from: any; to: any }> = {}
  for (const field of Object.keys(data)) {
    const oldVal = (customer as any)[field]
    const newVal = data[field]
    // Date 비교를 위한 정규화
    const oldStr = oldVal instanceof Date ? oldVal.toISOString() : oldVal
    const newStr = newVal instanceof Date ? newVal.toISOString() : newVal
    if (oldStr !== newStr) {
      changes[field] = {
        from: oldVal instanceof Date ? oldVal.toISOString().split('T')[0] : oldVal,
        to: newVal instanceof Date ? newVal.toISOString().split('T')[0] : newVal,
      }
    }
  }

  const updated = await prisma.customer.update({
    where: { id: customerId },
    data,
  })

  // 감사 로그 기록
  if (Object.keys(changes).length > 0) {
    if (changes.status) {
      await logAudit(user.id, 'CUSTOMER_STATUS_CHANGED', 'customer', customerId, {
        oldStatus: changes.status.from,
        newStatus: changes.status.to,
      })
    }
    await logAudit(user.id, 'CUSTOMER_UPDATED', 'customer', customerId, {
      customerName: customer.name,
      changes,
    })
  }

  return NextResponse.json({ ok: true, customer: updated })
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const customerId = (await params).id
  const { session, error } = await requireConsultantOwnership(customerId)
  if (error) return error

  const user = session!.user as any
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      assignments: {
        orderBy: { createdAt: 'desc' },
        include: {
          consultant: { select: { id: true, name: true, email: true } },
        },
      },
    },
  })

  if (!customer || customer.deletedAt) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  }

  // 조교에게 adminMemo 숨김
  const data = user.role === 'ADMIN' ? customer : { ...customer, adminMemo: null }
  return NextResponse.json(data)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req)
  const limit = apiLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  const { session, error } = await requireAdmin()
  if (error) return error

  const customerId = (await params).id

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true, deletedAt: true, name: true },
  })

  if (!customer || customer.deletedAt) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  }

  await prisma.$transaction([
    prisma.assignment.updateMany({
      where: { customerId, activeTo: null },
      data: { activeTo: new Date() },
    }),
    prisma.customer.update({
      where: { id: customerId },
      data: { deletedAt: new Date() },
    }),
  ])

  await logAudit((session!.user as any).id, 'CUSTOMER_DELETED', 'customer', customerId, {
    customerName: customer.name,
  })

  return NextResponse.json({ ok: true })
}
