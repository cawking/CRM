import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-guard'

const CSV_HEADERS_BASE = [
  '고객명', '연락처', '이메일', '상태', '통화상태', '세미나결제',
  '세미나 참석일', '참석재확인', '거래종목', '선물경험', '시드', '투자성향',
  '상담 메모',
]
const CSV_HEADERS_ADMIN_ONLY = ['관리자 메모']
const CSV_HEADERS_TAIL = ['담당조교', '등록일']

function escapeCsv(val: string | null | undefined): string {
  if (val == null) return ''
  const s = String(val)
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth()
  if (error) return error

  const user = session!.user as any
  const url = req.nextUrl
  const status = url.searchParams.get('status') ?? undefined
  const callStatus = url.searchParams.get('callStatus') ?? undefined
  const q = url.searchParams.get('q')?.trim() ?? undefined

  const where: any = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(callStatus === '__none__'
      ? { callStatus: null }
      : callStatus ? { callStatus } : {}),
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { consultMemo: { contains: q, mode: 'insensitive' } },
      ...(user.role === 'ADMIN' ? [{ adminMemo: { contains: q, mode: 'insensitive' } }] : []),
      { discordNickname: { contains: q, mode: 'insensitive' } },
      { cafeNickname: { contains: q, mode: 'insensitive' } },
      { linkcellId: { contains: q, mode: 'insensitive' } },
      { note: { contains: q, mode: 'insensitive' } },
      { remarks: { contains: q, mode: 'insensitive' } },
    ]
  }

  if (user.role === 'CONSULTANT') {
    where.assignments = {
      some: { consultantId: user.id, activeTo: null },
    }
  }

  const isAdmin = user.role === 'ADMIN'
  const BATCH_SIZE = 500

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      const BOM = '\uFEFF'
      const headers = [...CSV_HEADERS_BASE, ...(isAdmin ? CSV_HEADERS_ADMIN_ONLY : []), ...CSV_HEADERS_TAIL]
      controller.enqueue(encoder.encode(BOM + headers.join(',')))

      let cursor: string | undefined
      let hasMore = true

      while (hasMore) {
        const batch = await prisma.customer.findMany({
          where,
          take: BATCH_SIZE,
          ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
          orderBy: { createdAt: 'desc' },
          include: {
            assignments: {
              where: { activeTo: null },
              include: { consultant: { select: { name: true } } },
              take: 1,
            },
          },
        })

        for (const c of batch) {
          const consultant = c.assignments[0]?.consultant?.name ?? ''
          const row = [
            escapeCsv(c.name),
            escapeCsv(c.phone),
            escapeCsv(c.email),
            escapeCsv(c.status),
            escapeCsv(c.callStatus),
            c.seminarPaid ? 'Y' : 'N',
            escapeCsv(c.seminarDate?.toISOString().split('T')[0]),
            c.attendanceConfirmed ? 'Y' : 'N',
            escapeCsv(c.tradingItem),
            escapeCsv(c.futuresExperience),
            escapeCsv(c.seed),
            escapeCsv(c.investmentStyle),
            escapeCsv(c.consultMemo),
            ...(isAdmin ? [escapeCsv(c.adminMemo)] : []),
            escapeCsv(consultant),
            c.createdAt.toISOString().split('T')[0],
          ]
          controller.enqueue(encoder.encode('\n' + row.join(',')))
        }

        if (batch.length < BATCH_SIZE) {
          hasMore = false
        } else {
          cursor = batch[batch.length - 1].id
        }
      }

      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="customers_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  })
}
