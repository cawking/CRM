import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-guard'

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
      { adminMemo: { contains: q, mode: 'insensitive' } },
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

  const customers = await prisma.customer.findMany({
    where,
    take: 10000,
    orderBy: { createdAt: 'desc' },
    include: {
      assignments: {
        where: { activeTo: null },
        include: {
          consultant: { select: { name: true } },
        },
        take: 1,
      },
    },
  })

  return NextResponse.json({ data: customers })
}
