import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const pathname = req.nextUrl.pathname

  // 인증 필요 경로: 토큰 없으면 로그인으로
  if (!token) {
    const loginUrl = new URL('/login', req.url)
    return NextResponse.redirect(loginUrl)
  }

  // mustChangePassword: dashboard 접근 시 settings로 강제 리다이렉트
  // (settings 페이지 자체와 password API는 허용)
  if (
    token.mustChangePassword &&
    pathname.startsWith('/dashboard') &&
    pathname !== '/dashboard/settings'
  ) {
    return NextResponse.redirect(new URL('/dashboard/settings', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Only protect page routes — API routes handle auth themselves (return 401)
    '/dashboard/:path*',
  ],
}
