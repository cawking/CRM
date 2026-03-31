import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authLimiter, getClientIp, rateLimitResponse } from '@/lib/rate-limit'

export async function GET(request: Request) {
  const ip = getClientIp(request)
  const limit = authLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')

  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  return NextResponse.json({ found: !!user })
}
