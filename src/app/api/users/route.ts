import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth-guard'
import { Role } from '@prisma/client'

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const roleParam = req.nextUrl.searchParams.get('role')
  const role = roleParam && Object.values(Role).includes(roleParam as Role)
    ? (roleParam as Role)
    : undefined

  const users = await prisma.user.findMany({
    where: {
      ...(role ? { role } : {}),
      isActive: true,
    },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json(users)
}
