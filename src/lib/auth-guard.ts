import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function requireAuth() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return { session: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  return { session, error: null }
}

export async function requireAdmin() {
  const { session, error } = await requireAuth()
  if (error) return { session: null, error }
  if ((session!.user as any).role !== 'ADMIN') {
    return { session: null, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { session: session!, error: null }
}

export async function requireConsultantOwnership(customerId: string) {
  const { session, error } = await requireAuth()
  if (error) return { session: null, error }
  const user = session!.user as any
  if (user.role === 'ADMIN') return { session: session!, error: null }

  // CONSULTANT는 본인 배정 고객만 접근 가능
  const { prisma } = await import('@/lib/prisma')
  const assignment = await prisma.assignment.findFirst({
    where: { customerId, consultantId: user.id, activeTo: null },
  })
  if (!assignment) {
    return { session: null, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { session: session!, error: null }
}
