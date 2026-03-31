interface RateLimitEntry {
  timestamps: number[]
}

interface RateLimiterOptions {
  maxRequests: number
  windowMs: number
}

interface RateLimitResult {
  allowed: boolean
  retryAfterMs: number
}

export class RateLimiter {
  private store = new Map<string, RateLimitEntry>()
  private maxRequests: number
  private windowMs: number
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  constructor(options: RateLimiterOptions) {
    this.maxRequests = options.maxRequests
    this.windowMs = options.windowMs
    this.cleanupTimer = setInterval(() => this.cleanup(), 5 * 60_000)
  }

  get storeSize(): number {
    return this.store.size
  }

  check(key: string): RateLimitResult {
    const now = Date.now()
    const windowStart = now - this.windowMs
    const entry = this.store.get(key)

    if (!entry) {
      this.store.set(key, { timestamps: [now] })
      return { allowed: true, retryAfterMs: 0 }
    }

    entry.timestamps = entry.timestamps.filter((t) => t > windowStart)

    if (entry.timestamps.length < this.maxRequests) {
      entry.timestamps.push(now)
      return { allowed: true, retryAfterMs: 0 }
    }

    const oldestInWindow = entry.timestamps[0]
    const retryAfterMs = oldestInWindow + this.windowMs - now

    return { allowed: false, retryAfterMs: Math.max(retryAfterMs, 0) }
  }

  cleanup(): void {
    const now = Date.now()
    const windowStart = now - this.windowMs
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > windowStart)
      if (entry.timestamps.length === 0) {
        this.store.delete(key)
      }
    }
  }

  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }
}

export const authLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60_000 })
export const webhookLimiter = new RateLimiter({ maxRequests: 30, windowMs: 60_000 })
export const apiLimiter = new RateLimiter({ maxRequests: 60, windowMs: 60_000 })

export function getClientIp(request: Request): string {
  const headers = new Headers(request.headers)
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  )
}

import { NextResponse } from 'next/server'

export function rateLimitResponse(retryAfterMs: number): NextResponse {
  return NextResponse.json(
    { error: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.' },
    {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) },
    }
  )
}
