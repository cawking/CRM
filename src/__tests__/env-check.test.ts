import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'

describe('validateEnv', () => {
  const originalEnv = process.env

  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv }
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('모든 필수 변수가 있으면 에러 없이 통과해야 함', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db'
    process.env.NEXTAUTH_SECRET = 'a-very-long-secret-at-least-16'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'

    const { validateEnv } = await import('@/lib/env-check')
    expect(() => validateEnv()).not.toThrow()
  })

  it('DATABASE_URL 누락 시 에러를 throw해야 함', async () => {
    delete process.env.DATABASE_URL
    process.env.NEXTAUTH_SECRET = 'a-very-long-secret-at-least-16'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'

    const { validateEnv } = await import('@/lib/env-check')
    expect(() => validateEnv()).toThrow('DATABASE_URL')
  })

  it('NEXTAUTH_SECRET이 16자 미만이면 에러를 throw해야 함', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db'
    process.env.NEXTAUTH_SECRET = 'short'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'

    const { validateEnv } = await import('@/lib/env-check')
    expect(() => validateEnv()).toThrow('NEXTAUTH_SECRET')
  })

  it('DATABASE_URL이 postgresql://로 시작하지 않으면 에러를 throw해야 함', async () => {
    process.env.DATABASE_URL = 'mysql://user:pass@localhost:3306/db'
    process.env.NEXTAUTH_SECRET = 'a-very-long-secret-at-least-16'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'

    const { validateEnv } = await import('@/lib/env-check')
    expect(() => validateEnv()).toThrow('DATABASE_URL')
  })

  it('선택 변수 누락 시 에러 없이 경고만 출력해야 함', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/db'
    process.env.NEXTAUTH_SECRET = 'a-very-long-secret-at-least-16'
    process.env.NEXTAUTH_URL = 'http://localhost:3000'
    delete process.env.STRIPE_SECRET_KEY

    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { validateEnv } = await import('@/lib/env-check')
    expect(() => validateEnv()).not.toThrow()
    consoleSpy.mockRestore()
  })
})
