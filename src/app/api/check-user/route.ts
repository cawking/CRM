import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')
  const password = searchParams.get('password')

  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { email }
  })

  if (!user) {
    return NextResponse.json({
      found: false,
      message: 'User not found'
    })
  }

  let passwordMatch = false
  if (password && user.password) {
    passwordMatch = await bcrypt.compare(password, user.password)
  }

  return NextResponse.json({
    found: true,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    passwordHashLength: user.password?.length,
    passwordHashPrefix: user.password?.substring(0, 20),
    passwordProvided: !!password,
    passwordMatch: passwordMatch
  })
}
