import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { RateLimiter } from '@/lib/rate-limit'

describe('RateLimiter', () => {
  let limiter: RateLimiter

  beforeEach(() => {
    vi.useFakeTimers()
    limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('제한 내 요청은 허용해야 함', () => {
    expect(limiter.check('ip-1').allowed).toBe(true)
    expect(limiter.check('ip-1').allowed).toBe(true)
    expect(limiter.check('ip-1').allowed).toBe(true)
  })

  it('제한 초과 시 차단해야 함', () => {
    limiter.check('ip-1')
    limiter.check('ip-1')
    limiter.check('ip-1')
    const result = limiter.check('ip-1')
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })

  it('다른 IP는 독립적으로 제한해야 함', () => {
    limiter.check('ip-1')
    limiter.check('ip-1')
    limiter.check('ip-1')
    expect(limiter.check('ip-1').allowed).toBe(false)
    expect(limiter.check('ip-2').allowed).toBe(true)
  })

  it('윈도우 경과 후 리셋되어야 함', () => {
    limiter.check('ip-1')
    limiter.check('ip-1')
    limiter.check('ip-1')
    expect(limiter.check('ip-1').allowed).toBe(false)
    vi.advanceTimersByTime(60_001)
    expect(limiter.check('ip-1').allowed).toBe(true)
  })

  it('retryAfterMs는 남은 윈도우 시간을 반환해야 함', () => {
    limiter.check('ip-1')
    limiter.check('ip-1')
    limiter.check('ip-1')
    vi.advanceTimersByTime(30_000)
    const result = limiter.check('ip-1')
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeLessThanOrEqual(30_000)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })
})
