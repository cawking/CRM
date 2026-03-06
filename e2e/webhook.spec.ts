/**
 * e2e/webhook.spec.ts
 *
 * Linkcell 웹훅 API E2E 테스트 (HTTP 레벨 — Playwright request 사용)
 *
 * 시나리오:
 * 1. 유효한 서명 + 타임스탬프 → 200 OK + customerId 반환
 * 2. 잘못된 서명 → 401
 * 3. 만료된 타임스탬프 → 401
 * 4. event_id 없음 → 400
 * 5. 중복 이벤트 (same event_id) → 200 + duplicate: true (idempotent)
 * 6. customer.created → 고객 생성 확인 (API /api/customers 조회)
 */

import { test, expect, type APIRequestContext } from '@playwright/test'
import { createHmac } from 'crypto'

const WEBHOOK_SECRET = process.env.LINKCELL_WEBHOOK_SECRET ?? 'test-webhook-secret-change-in-prod'
const WEBHOOK_URL = '/api/webhooks/linkcell'

function buildWebhookHeaders(
  body: string,
  secret: string,
  options?: { badSignature?: boolean; expiredTimestamp?: boolean; noEventId?: boolean }
) {
  const nowSec = Math.floor(Date.now() / 1000)
  const timestamp = options?.expiredTimestamp
    ? String(nowSec - 400) // 6분 전 (5분 window 초과)
    : String(nowSec)

  const sig = options?.badSignature
    ? 'sha256=badbadbadbad0000000000000000000000000000000000000000000000000000'
    : 'sha256=' + createHmac('sha256', secret).update(body).digest('hex')

  const parsed = JSON.parse(body) as Record<string, unknown>
  const eventId = options?.noEventId ? undefined : ((parsed.event_id as string) ?? 'evt-test')

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-linkcell-signature': sig,
    'x-linkcell-timestamp': timestamp,
  }
  if (eventId) headers['x-linkcell-event-id'] = eventId

  return headers
}

function buildPayload(overrides?: Partial<{
  event_id: string
  event_type: string
  customerId: string
  name: string
}>) {
  const id = overrides?.customerId ?? `e2e-cust-${Date.now()}`
  return JSON.stringify({
    event_id: overrides?.event_id ?? `evt-${Date.now()}`,
    event_type: overrides?.event_type ?? 'customer.created',
    timestamp: Math.floor(Date.now() / 1000),
    data: {
      id,
      name: overrides?.name ?? 'E2E 테스트 고객',
      phone: '010-9999-0000',
      email: 'e2e@test.com',
    },
  })
}

test.describe('Linkcell 웹훅 API', () => {
  // request는 storageState 없이 순수 HTTP 클라이언트로 동작
  test.use({ storageState: { cookies: [], origins: [] } })

  test('유효한 웹훅 → 200 + customerId 반환', async ({ request }) => {
    const body = buildPayload()
    const headers = buildWebhookHeaders(body, WEBHOOK_SECRET)

    const res = await request.post(WEBHOOK_URL, { data: body, headers })
    expect(res.status()).toBe(200)

    const json = await res.json()
    expect(json.ok).toBe(true)
    expect(json.customerId).toBeTruthy()
  })

  test('잘못된 서명 → 401', async ({ request }) => {
    const body = buildPayload({ event_id: `evt-badsig-${Date.now()}` })
    const headers = buildWebhookHeaders(body, WEBHOOK_SECRET, { badSignature: true })

    const res = await request.post(WEBHOOK_URL, { data: body, headers })
    expect(res.status()).toBe(401)

    const json = await res.json()
    expect(json.error).toMatch(/signature/i)
  })

  test('만료된 타임스탬프 → 401', async ({ request }) => {
    const body = buildPayload({ event_id: `evt-expired-${Date.now()}` })
    const headers = buildWebhookHeaders(body, WEBHOOK_SECRET, { expiredTimestamp: true })

    const res = await request.post(WEBHOOK_URL, { data: body, headers })
    expect(res.status()).toBe(401)

    const json = await res.json()
    expect(json.error).toMatch(/timestamp/i)
  })

  test('event_id 없음 → 400', async ({ request }) => {
    const basePayload = {
      // event_id 필드 없음
      event_type: 'customer.created',
      timestamp: Math.floor(Date.now() / 1000),
      data: { id: `e2e-no-id-${Date.now()}`, name: '테스트' },
    }
    const body = JSON.stringify(basePayload)
    const headers = buildWebhookHeaders(body, WEBHOOK_SECRET, { noEventId: true })

    const res = await request.post(WEBHOOK_URL, { data: body, headers })
    expect(res.status()).toBe(400)

    const json = await res.json()
    expect(json.error).toMatch(/event_id/i)
  })

  test('중복 이벤트 → 200 + duplicate: true (idempotent)', async ({ request }) => {
    const eventId = `evt-dup-${Date.now()}`
    const body = buildPayload({ event_id: eventId })

    // 첫 번째 요청
    const res1 = await request.post(WEBHOOK_URL, {
      data: body,
      headers: buildWebhookHeaders(body, WEBHOOK_SECRET),
    })
    expect(res1.status()).toBe(200)
    const json1 = await res1.json()
    expect(json1.ok).toBe(true)
    expect(json1.duplicate).toBeUndefined() // 첫 번째는 duplicate 아님

    // 두 번째 동일 이벤트 (타임스탬프만 새로 생성)
    const body2 = buildPayload({ event_id: eventId })
    const res2 = await request.post(WEBHOOK_URL, {
      data: body2,
      headers: buildWebhookHeaders(body2, WEBHOOK_SECRET),
    })
    expect(res2.status()).toBe(200)
    const json2 = await res2.json()
    expect(json2.ok).toBe(true)
    expect(json2.duplicate).toBe(true) // 중복 처리
  })

  test('customer.created → 고객 API에서 조회 가능', async ({ request, browser }) => {
    const uniqueName = `E2E고객_${Date.now()}`
    const uniqueId = `e2e-lookup-${Date.now()}`
    const body = buildPayload({ name: uniqueName, customerId: uniqueId })

    const webhookRes = await request.post(WEBHOOK_URL, {
      data: body,
      headers: buildWebhookHeaders(body, WEBHOOK_SECRET),
    })
    expect(webhookRes.status()).toBe(200)
    const { customerId } = await webhookRes.json()
    expect(customerId).toBeTruthy()

    // 인증된 컨텍스트로 고객 API 조회
    const context = await browser.newContext({
      storageState: 'e2e/.auth/admin.json',
    })
    const authRequest = context.request

    const customerRes = await authRequest.get(`/api/customers/${customerId}`)
    expect(customerRes.status()).toBe(200)
    const customer = await customerRes.json()
    expect(customer.name).toBe(uniqueName)

    await context.close()
  })
})
