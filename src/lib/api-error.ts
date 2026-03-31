import { NextResponse } from 'next/server'

export type ApiErrorCode = 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'RATE_LIMITED' | 'SERVER_ERROR'

export function apiError(
  status: number,
  message: string,
  internalDetail?: string,
  code?: ApiErrorCode
): NextResponse {
  if (internalDetail) {
    console.error('[API Error]', internalDetail)
  }

  const body: { error: string; code?: string } = { error: message }
  if (code) body.code = code

  return NextResponse.json(body, { status })
}
