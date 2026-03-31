import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { RateLimiter } from '@/lib/rate-limit'

describe('RateLimiter cleanup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('cleanup()은 빈 타임스탬프 entry를 삭제해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.check('ip-stale')

    vi.advanceTimersByTime(61_000)
    limiter.cleanup()

    expect(limiter.storeSize).toBe(0)
  })

  it('cleanup()은 활성 entry를 유지해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.check('ip-active')

    vi.advanceTimersByTime(30_000)
    limiter.cleanup()

    expect(limiter.storeSize).toBe(1)
  })

  it('destroy()는 cleanup interval을 해제해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.destroy()
    expect(limiter.storeSize).toBe(0)
  })
})
