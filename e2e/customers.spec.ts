/**
 * e2e/customers.spec.ts
 *
 * 고객 관리 E2E 테스트 (관리자 인증 상태 — storageState 사용)
 *
 * 시나리오:
 * 1. 고객 목록 페이지 진입 → 기본 UI 요소 렌더링
 * 2. 상태 필터 탭 클릭 → URL 쿼리 변경 + 필터 적용
 * 3. 고객 카드 클릭 → 상세 페이지 이동
 * 4. 상세 페이지 — 고객 정보/상담 기록 섹션 렌더링
 * 5. 뒤로 가기 링크 → 목록으로 복귀
 * 6. ADMIN 탭에서 미배정(UNASSIGNED) 탭 노출 확인
 */

import { test, expect } from '@playwright/test'

// storageState는 playwright.config.ts의 chromium project에서 자동 주입

test.describe('고객 관리', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/customers')
    await expect(page).toHaveURL(/\/dashboard\/customers/, { timeout: 8_000 })
  })

  test('고객 목록 페이지 — 기본 UI 요소 렌더링', async ({ page }) => {
    await expect(page.getByRole('heading', { name: '고객 관리' })).toBeVisible()
    // 상태 필터 탭 — nav 영역의 정확한 텍스트로 선택
    const filterArea = page.locator('div.border-b')
    await expect(filterArea.getByRole('link', { name: '전체', exact: true })).toBeVisible()
    await expect(filterArea.getByRole('link', { name: '대기', exact: true })).toBeVisible()
    await expect(filterArea.getByRole('link', { name: '상담 중', exact: true })).toBeVisible()
    await expect(filterArea.getByRole('link', { name: '종료', exact: true })).toBeVisible()
    // ADMIN이므로 미배정 탭도 보여야 함
    await expect(filterArea.getByRole('link', { name: /미배정/ })).toBeVisible()
  })

  test('상태 필터 탭 — PENDING 클릭 → URL에 status=PENDING 반영', async ({ page }) => {
    const filterArea = page.locator('div.border-b')
    const pendingTab = filterArea.getByRole('link', { name: '대기', exact: true })
    await expect(pendingTab).toBeVisible() // hydration 완료 대기
    await pendingTab.click()
    await expect(page).toHaveURL(/status=PENDING/, { timeout: 5_000 })
  })

  test('상태 필터 탭 — 전체 클릭 → status 쿼리 제거', async ({ page }) => {
    // 먼저 필터 걸고
    await page.goto('/dashboard/customers?status=PENDING')
    await page.getByRole('link', { name: '전체' }).click()
    await expect(page).toHaveURL(/\/dashboard\/customers$/, { timeout: 5_000 })
  })

  test('ADMIN — 미배정 탭 표시 및 클릭', async ({ page }) => {
    const unassignedTab = page.getByRole('link', { name: /미배정/ })
    await expect(unassignedTab).toBeVisible()
    await unassignedTab.click()
    await expect(page).toHaveURL(/status=UNASSIGNED/, { timeout: 5_000 })
  })

  test('총 고객 수 표시', async ({ page }) => {
    // "총 N명" 텍스트가 렌더링되어야 함
    await expect(page.getByText(/총 \d+명/)).toBeVisible({ timeout: 5_000 })
  })

  test('고객 카드 존재 시 클릭 → 상세 모달 또는 패널 열림', async ({ page }) => {
    const firstCard = page.locator('.customer-card').first()
    const hasCards = await firstCard.isVisible().catch(() => false)

    if (!hasCards) {
      // 고객이 없으면 빈 상태 메시지 확인
      await expect(page.getByText('고객이 없습니다')).toBeVisible()
      return
    }

    await firstCard.click()
    // 슬라이드 모달 or 상세 페이지가 열려야 함
    const modal = page.locator('[role="dialog"]')
    const navigated = await page.waitForURL(/\/dashboard\/customers\/[a-z0-9]+/, { timeout: 3_000 }).then(() => true).catch(() => false)
    if (!navigated) {
      await expect(modal).toBeVisible({ timeout: 5_000 })
    }
  })

  test('고객 상세 페이지 — 필수 섹션 렌더링', async ({ page }) => {
    // API로 고객 ID를 가져와 직접 상세 페이지로 이동
    const res = await page.request.get('/api/customers')
    const data = await res.json()
    const customers = data.data ?? data.customers ?? data
    if (!Array.isArray(customers) || customers.length === 0) { test.skip(); return }

    await page.goto(`/dashboard/customers/${customers[0].id}`)
    await expect(page).toHaveURL(/\/dashboard\/customers\/[a-z0-9]+/, { timeout: 8_000 })

    // 뒤로가기 링크
    await expect(page.getByRole('link', { name: /← 고객 목록/ })).toBeVisible()
    // 상담 기록 섹션
    await expect(page.getByRole('heading', { name: '상담 기록' })).toBeVisible()
    // 새 상담 메모 폼
    await expect(page.getByPlaceholder(/상담 내용을 입력/)).toBeVisible()
    await expect(page.getByRole('button', { name: '메모 추가' })).toBeVisible()
  })

  test('고객 상세 → 뒤로 가기 → 목록 복귀', async ({ page }) => {
    // API로 고객 ID를 가져와 직접 상세 페이지로 이동
    const res = await page.request.get('/api/customers')
    const data = await res.json()
    const customers = data.data ?? data.customers ?? data
    if (!Array.isArray(customers) || customers.length === 0) { test.skip(); return }

    await page.goto(`/dashboard/customers/${customers[0].id}`)
    await expect(page).toHaveURL(/\/dashboard\/customers\/[a-z0-9]+/, { timeout: 8_000 })

    await page.getByRole('link', { name: /← 고객 목록/ }).click()
    await expect(page).toHaveURL(/\/dashboard\/customers$/, { timeout: 5_000 })
  })

  test('ADMIN — 상태 드롭다운으로 고객 상태 변경', async ({ page }) => {
    // API로 고객 ID를 가져와 직접 상세 페이지로 이동
    const res = await page.request.get('/api/customers')
    const data = await res.json()
    const customers = data.data ?? data.customers ?? data
    if (!Array.isArray(customers) || customers.length === 0) { test.skip(); return }

    await page.goto(`/dashboard/customers/${customers[0].id}`)
    await expect(page).toHaveURL(/\/dashboard\/customers\/[a-z0-9]+/, { timeout: 8_000 })

    // ADMIN에게 상태 드롭다운이 보여야 함
    const select = page.getByRole('combobox', { name: '고객 상태 변경' })
    await expect(select).toBeVisible()

    const originalStatus = await select.inputValue()

    // 다른 상태로 변경
    const newStatus = originalStatus === 'CLOSED' ? 'PENDING' : 'CLOSED'
    await select.selectOption(newStatus)

    // 변경 반영 확인
    await expect(select).toHaveValue(newStatus)

    // 원래 상태로 복원
    await select.selectOption(originalStatus)
    await expect(select).toHaveValue(originalStatus)
  })
})

test.describe('수동 고객 등록', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/customers')
    await expect(page).toHaveURL(/\/dashboard\/customers/, { timeout: 8_000 })
  })

  test('ADMIN — 고객 추가 버튼 노출', async ({ page }) => {
    await expect(page.getByRole('button', { name: '고객 추가' })).toBeVisible()
  })

  test('고객 추가 버튼 클릭 → 모달 열림', async ({ page }) => {
    await page.getByRole('button', { name: '고객 추가' }).click()
    await expect(page.getByRole('heading', { name: '수동 고객 등록' })).toBeVisible()
    await expect(page.getByPlaceholder('홍길동')).toBeVisible()
  })

  test('모달 취소 → 닫힘', async ({ page }) => {
    await page.getByRole('button', { name: '고객 추가' }).click()
    await page.getByRole('button', { name: '취소' }).click()
    await expect(page.getByRole('heading', { name: '수동 고객 등록' })).not.toBeVisible()
  })

  test('이름만 입력해도 등록 성공 → 목록에 나타남', async ({ page }) => {
    const uniqueName = `테스트고객_${Date.now()}`
    await page.getByRole('button', { name: '고객 추가' }).click()
    await page.getByPlaceholder('홍길동').fill(uniqueName)
    await page.getByRole('button', { name: '등록' }).click()
    // 모달이 닫히고 목록에 새 고객이 표시되어야 함
    await expect(page.getByRole('heading', { name: '수동 고객 등록' })).not.toBeVisible({ timeout: 5_000 })
    await expect(page.getByText(uniqueName)).toBeVisible({ timeout: 5_000 })
  })

  test('POST /api/customers — 이름 없이 요청 → 400', async ({ request }) => {
    const res = await request.post('/api/customers', { data: { phone: '010-0000-0000' } })
    expect(res.status()).toBe(400)
  })

  test('POST /api/customers — 정상 요청 → 201', async ({ request }) => {
    const res = await request.post('/api/customers', {
      data: { name: `API테스트_${Date.now()}`, phone: '010-1234-5678', email: 'test@example.com' },
    })
    expect(res.status()).toBe(201)
    const body = await res.json()
    expect(body.provider).toBe('manual')
    expect(body.status).toBe('PENDING')
  })

  test('고객 등록 후 CUSTOMER_CREATED 감사로그 확인', async ({ request }) => {
    const uniqueName = `감사로그테스트_${Date.now()}`
    const createRes = await request.post('/api/customers', {
      data: { name: uniqueName },
    })
    expect(createRes.status()).toBe(201)
    const customer = await createRes.json()

    // 감사로그 확인
    const auditRes = await request.get('/api/audit-logs?limit=5')
    expect(auditRes.status()).toBe(200)
    const { logs } = await auditRes.json()
    const log = logs.find(
      (l: any) => l.targetId === customer.id && l.action === 'CUSTOMER_CREATED',
    )
    expect(log).toBeDefined()
    expect(log.meta.source).toBe('manual')
    expect(log.meta.name).toContain('감사로그테스트')
  })
})

test.describe('대시보드 자동 갱신', () => {
  test('대시보드에 마지막 갱신 시각 표시기가 렌더링된다', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 8_000 })
    const poller = page.locator('[data-testid="dashboard-poller"]')
    await expect(poller).toBeVisible({ timeout: 8_000 })
    await expect(poller).toContainText(/갱신/, { timeout: 5_000 })
  })
})
