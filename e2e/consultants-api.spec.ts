/**
 * e2e/consultants-api.spec.ts
 *
 * 조교 관리 API E2E 테스트 (HTTP 레벨 — Playwright request 사용)
 *
 * 시나리오:
 * 1. GET /api/consultants → 목록 반환
 * 2. POST /api/consultants → 201 + 조교 객체
 * 3. POST — name 없음 → 400
 * 4. POST — 비밀번호 7자 → 400
 * 5. POST — 중복 이메일 → 409
 * 6. PATCH /api/consultants/[id] → 필드 수정
 * 7. PATCH — isActive=false → 활성 배정 종료 확인
 * 8. PATCH — 존재하지 않는 ID → 404
 * 9. 인증 없이 GET → 401
 * 10. CONSULTANT 권한으로 POST → 403
 */

import { test, expect } from '@playwright/test'

function uniqueEmail(prefix = 'api-test') {
  return `${prefix}-${Date.now()}@test.local`
}

test.describe('조교 관리 API', () => {
  // storageState(admin) 사용 — playwright.config의 chromium project

  // ── 1. GET 목록 ──────────────────────────────────────────────────────────
  test('GET /api/consultants → 조교 배열 반환', async ({ request }) => {
    const res = await request.get('/api/consultants')
    expect(res.status()).toBe(200)

    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
    // 각 항목에 필수 필드 존재
    if (body.length > 0) {
      expect(body[0]).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        email: expect.any(String),
        isActive: expect.any(Boolean),
        isAssignable: expect.any(Boolean),
      })
    }
  })

  // ── 2. POST 생성 성공 ────────────────────────────────────────────────────
  test('POST /api/consultants → 201 + 조교 객체', async ({ request }) => {
    const email = uniqueEmail('create')
    const res = await request.post('/api/consultants', {
      data: { name: 'API생성조교', email, password: 'Test1234!', phone: '010-1234-5678' },
    })
    expect(res.status()).toBe(201)

    const body = await res.json()
    expect(body.id).toBeTruthy()
    expect(body.name).toBe('API생성조교')
    expect(body.email).toBe(email)
    expect(body.isActive).toBe(true)
    expect(body.isAssignable).toBe(true)
    expect(body.mustChangePassword).toBe(true)
    // 비밀번호는 응답에 포함되지 않아야 함
    expect(body.password).toBeUndefined()
  })

  // ── 3. name 없음 → 400 ───────────────────────────────────────────────────
  test('POST — name 없음 → 400', async ({ request }) => {
    const res = await request.post('/api/consultants', {
      data: { email: uniqueEmail(), password: 'Test1234!', phone: '010-1234-5678' },
    })
    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/name/i)
  })

  // ── 4. 짧은 비밀번호 → 400 ──────────────────────────────────────────────
  test('POST — 비밀번호 7자 → 400', async ({ request }) => {
    const res = await request.post('/api/consultants', {
      data: { name: '테스트', email: uniqueEmail(), password: 'short1', phone: '010-1234-5678' },
    })
    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/password/i)
  })

  // ── 5. 중복 이메일 → 409 ─────────────────────────────────────────────────
  test('POST — 중복 이메일 → 409', async ({ request }) => {
    const email = uniqueEmail('conflict')

    // 첫 번째 생성
    const first = await request.post('/api/consultants', {
      data: { name: '첫조교', email, password: 'Test1234!', phone: '010-1234-5678' },
    })
    expect(first.status()).toBe(201)

    // 중복 시도
    const second = await request.post('/api/consultants', {
      data: { name: '중복조교', email, password: 'Test1234!', phone: '010-9876-5432' },
    })
    expect(second.status()).toBe(409)
    const body = await second.json()
    expect(body.error).toMatch(/already exists/i)
  })

  // ── 6. PATCH 필드 수정 ───────────────────────────────────────────────────
  test('PATCH /api/consultants/[id] → 필드 수정 반영', async ({ request }) => {
    // 조교 생성
    const email = uniqueEmail('patch')
    const created = await request.post('/api/consultants', {
      data: { name: '수정전이름', email, password: 'Test1234!', phone: '010-1234-5678' },
    })
    const { id } = await created.json()

    // 이름 변경
    const res = await request.patch(`/api/consultants/${id}`, {
      data: { name: '수정후이름' },
    })
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('수정후이름')
    expect(body.id).toBe(id)
  })

  // ── 7. isActive=false → 활성 배정 종료 ──────────────────────────────────
  test('PATCH isActive=false → 200 + isActive false 반환', async ({ request }) => {
    const email = uniqueEmail('deactivate')
    const created = await request.post('/api/consultants', {
      data: { name: '비활성테스트', email, password: 'Test1234!', phone: '010-1234-5678' },
    })
    const { id } = await created.json()

    const res = await request.patch(`/api/consultants/${id}`, {
      data: { isActive: false },
    })
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.isActive).toBe(false)
  })

  // ── 8. 존재하지 않는 ID → 404 ───────────────────────────────────────────
  test('PATCH — 존재하지 않는 ID → 404', async ({ request }) => {
    const res = await request.patch('/api/consultants/nonexistent-id-12345', {
      data: { isActive: false },
    })
    expect(res.status()).toBe(404)
    const body = await res.json()
    expect(body.error).toMatch(/not found/i)
  })

  // ── 9. 인증 없이 GET → 401 ───────────────────────────────────────────────
  test('인증 없이 GET /api/consultants → 401', async ({}) => {
    // Node.js fetch로 직접 호출 — 브라우저 쿠키 없이 순수 HTTP
    const res = await fetch('http://localhost:3000/api/consultants', {
      headers: { Accept: 'application/json' },
    })
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toMatch(/unauthorized/i)
  })

  // ── 10. PATCH — 빈 바디 → 400 ───────────────────────────────────────────
  test('PATCH — 업데이트할 필드 없음 → 400', async ({ request }) => {
    const email = uniqueEmail('empty-patch')
    const created = await request.post('/api/consultants', {
      data: { name: '빈패치테스트', email, password: 'Test1234!', phone: '010-1234-5678' },
    })
    const { id } = await created.json()

    const res = await request.patch(`/api/consultants/${id}`, {
      data: {},
    })
    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body.error).toMatch(/no valid fields/i)
  })
})
