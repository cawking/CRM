/**
 * check-user API 보안 테스트
 * - 응답에 패스워드 관련 필드가 포함되지 않아야 함
 * - 존재/비존재 사용자 응답 형태가 동일해야 함 (타이밍 공격 방지)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockFindUnique } = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: mockFindUnique },
  },
}))

vi.mock('bcryptjs', () => ({
  default: { compare: vi.fn().mockResolvedValue(false) },
}))

vi.mock('@/lib/rate-limit', () => ({
  authLimiter: { check: () => ({ allowed: true, retryAfterMs: 0 }) },
  getClientIp: () => 'test-ip',
  rateLimitResponse: () => new Response(JSON.stringify({ error: 'rate limited' }), { status: 429 }),
}))

import { GET } from '@/app/api/check-user/route'

function makeRequest(email: string, password?: string) {
  const url = new URL('http://localhost:3000/api/check-user')
  url.searchParams.set('email', email)
  if (password) url.searchParams.set('password', password)
  return new Request(url.toString())
}

describe('check-user API 보안', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('응답에 passwordHashLength가 포함되지 않아야 함', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'u1', email: 'test@test.com', name: 'Test',
      password: '$2a$12$hashedpassword', role: 'ADMIN',
      isActive: true, mustChangePassword: false,
    })
    const res = await GET(makeRequest('test@test.com'))
    const body = await res.json()
    expect(body).not.toHaveProperty('passwordHashLength')
  })

  it('응답에 passwordHashPrefix가 포함되지 않아야 함', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'u1', email: 'test@test.com', name: 'Test',
      password: '$2a$12$hashedpassword', role: 'ADMIN',
      isActive: true, mustChangePassword: false,
    })
    const res = await GET(makeRequest('test@test.com'))
    const body = await res.json()
    expect(body).not.toHaveProperty('passwordHashPrefix')
  })

  it('응답에 passwordMatch가 포함되지 않아야 함', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'u1', email: 'test@test.com', name: 'Test',
      password: '$2a$12$hashedpassword', role: 'ADMIN',
      isActive: true, mustChangePassword: false,
    })
    const res = await GET(makeRequest('test@test.com', 'pw'))
    const body = await res.json()
    expect(body).not.toHaveProperty('passwordMatch')
  })

  it('응답에 role/isActive/mustChangePassword가 포함되지 않아야 함', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'u1', email: 'test@test.com', name: 'Test',
      password: '$2a$12$hashedpassword', role: 'ADMIN',
      isActive: true, mustChangePassword: false,
    })
    const res = await GET(makeRequest('test@test.com'))
    const body = await res.json()
    expect(body).not.toHaveProperty('role')
    expect(body).not.toHaveProperty('isActive')
    expect(body).not.toHaveProperty('mustChangePassword')
  })

  it('존재하지 않는 사용자도 동일한 응답 구조를 반환해야 함', async () => {
    mockFindUnique.mockResolvedValue(null)
    const res = await GET(makeRequest('nobody@test.com'))
    const body = await res.json()
    expect(body).toHaveProperty('found', false)
    expect(Object.keys(body).sort()).toEqual(['found'].sort())
  })

  it('존재하는 사용자는 found: true만 반환해야 함', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'u1', email: 'test@test.com', name: 'Test',
      password: '$2a$12$hash', role: 'ADMIN',
      isActive: true, mustChangePassword: false,
    })
    const res = await GET(makeRequest('test@test.com'))
    const body = await res.json()
    expect(body).toEqual({ found: true })
  })

  it('이메일 없이 호출 시 400 반환', async () => {
    const req = new Request('http://localhost:3000/api/check-user')
    const res = await GET(req)
    expect(res.status).toBe(400)
  })
})
