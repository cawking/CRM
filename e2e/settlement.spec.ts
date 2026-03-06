/**
 * e2e/settlement.spec.ts
 *
 * 정산 시스템 E2E 테스트
 *
 * 시나리오:
 * 1. POST /api/webhooks/stripe — Stripe 서명 없이 → 400 (서명 검증 실패)
 * 2. /dashboard/referral 페이지 렌더링 확인 (ADMIN)
 * 3. /dashboard/settlements 페이지 렌더링 확인 (ADMIN)
 * 4. /dashboard/settlements/mine 페이지 렌더링 확인 (ADMIN — 빈 상태)
 * 5. /ref/[존재하지않는코드] → 404
 * 6. /payment/success 페이지 렌더링 확인
 * 7. 인증 없이 GET /api/settlements/mine → 401
 */

import { test, expect } from '@playwright/test'

test.describe('정산 시스템', () => {
  // ── 1. Stripe 웹훅 — 서명 없으면 400 ─────────────────────────────────────
  test('POST /api/webhooks/stripe — 서명 없이 → 400', async ({}) => {
    const res = await fetch('http://localhost:3000/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'checkout.session.completed' }),
    })
    expect(res.status).toBe(400)
  })

  // ── 2. /dashboard/referral 페이지 렌더링 ──────────────────────────────────
  test('/dashboard/referral 페이지 렌더링', async ({ page }) => {
    await page.goto('/dashboard/referral')

    await expect(page.locator('h1').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('h1').first()).toContainText(/레퍼럴|Referral/i)
  })

  // ── 3. /dashboard/settlements 페이지 렌더링 (ADMIN) ───────────────────────
  test('/dashboard/settlements 페이지 렌더링', async ({ page }) => {
    await page.goto('/dashboard/settlements')

    await expect(page.locator('h1').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('h1').first()).toContainText(/정산 관리|Settlements/i)
  })

  // ── 4. /dashboard/settlements/mine 페이지 렌더링 ──────────────────────────
  test('/dashboard/settlements/mine 페이지 렌더링', async ({ page }) => {
    await page.goto('/dashboard/settlements/mine')

    await expect(page.locator('h1').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('h1').first()).toContainText(/내 정산|My Earnings/i)
  })

  // ── 5. /ref/[없는코드] → 404 ──────────────────────────────────────────────
  test('/ref/존재하지않는코드 → 404', async ({ page }) => {
    await page.goto('/ref/this-code-does-not-exist-xyz-9999')
    // Next.js 404 페이지
    await expect(page.locator('body')).toContainText(/404|not found/i, { timeout: 8_000 })
  })

  // ── 6. /payment/success 페이지 렌더링 ─────────────────────────────────────
  test('/payment/success 페이지 렌더링', async ({ page }) => {
    await page.goto('/payment/success')

    await expect(page.locator('h1').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('h1').first()).toContainText(/결제 완료/i)
  })

  // ── 7. 인증 없이 GET /api/settlements/mine → 401 ──────────────────────────
  test('인증 없이 GET /api/settlements/mine → 401', async ({}) => {
    const res = await fetch('http://localhost:3000/api/settlements/mine', {
      headers: { Accept: 'application/json' },
    })
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toMatch(/unauthorized/i)
  })
})
