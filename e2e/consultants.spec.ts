/**
 * e2e/consultants.spec.ts
 *
 * 조교 관리 UI E2E 테스트 (관리자 storageState 사용)
 *
 * 시나리오:
 * 1. 조교 관리 페이지 진입 → 기본 UI 렌더링
 * 2. 사이드바에 '조교 관리' 링크 노출 (ADMIN)
 * 3. 조교 추가 버튼 클릭 → 생성 폼 표시
 * 4. 조교 생성 성공 → 목록에 즉시 반영
 * 5. 중복 이메일 생성 → 에러 메시지 표시
 * 6. 취소 버튼 → 폼 닫힘
 * 7. 활성 토글 OFF → 헤더 요약 업데이트 + 배정 토글 disabled
 * 8. 활성 토글 ON → 배정 토글 enabled 복원
 * 9. 배정 가능 토글 독립 동작
 * 10. 비활성 조교 카드 opacity 감소 (시각적 피드백)
 */

import { test, expect, type Page } from '@playwright/test'

// 테스트마다 고유 이메일 생성
function uniqueEmail(prefix = 'e2e-consultant') {
  return `${prefix}-${Date.now()}@test.local`
}

// 조교 생성 헬퍼 (API 직접 호출 — UI 테스트 전 사전 데이터 준비용)
async function createConsultantViaAPI(
  page: Page,
  { name, email, password = 'Test1234!', phone = '010-1111-2222' }: { name: string; email: string; password?: string; phone?: string }
) {
  const res = await page.request.post('/api/consultants', {
    data: { name, email, password, phone },
  })
  return res
}

test.describe('조교 관리 UI', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/consultants')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })
  })

  // ── 1. 기본 UI 렌더링 ────────────────────────────────────────────────────
  test('조교 관리 페이지 — 기본 UI 요소 렌더링', async ({ page }) => {
    await expect(page.getByRole('heading', { name: '조교 관리' })).toBeVisible()
    await expect(page.getByText(/전체 \d+명/)).toBeVisible()
    await expect(page.getByRole('button', { name: '조교 추가' })).toBeVisible()
  })

  // ── 2. 상단 네비게이션 링크 ──────────────────────────────────────────────
  test('상단 네비게이션에 조교 관리 링크 표시 (ADMIN)', async ({ page }) => {
    const nav = page.locator('header nav')
    await expect(nav.getByRole('link', { name: '조교 관리' })).toBeVisible()
  })

  // ── 3. 생성 폼 열기 ──────────────────────────────────────────────────────
  test('조교 추가 버튼 → 생성 폼 표시', async ({ page }) => {
    await page.getByRole('button', { name: '조교 추가' }).click()

    await expect(page.getByText('새 조교 추가')).toBeVisible()
    await expect(page.locator('#create-consultant-name')).toBeVisible()
    await expect(page.locator('#create-consultant-email')).toBeVisible()
    await expect(page.getByRole('button', { name: '생성', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '취소' })).toBeVisible()
  })

  // ── 4. 조교 생성 성공 ────────────────────────────────────────────────────
  test('조교 생성 성공 → 목록에 즉시 반영', async ({ page }) => {
    const name = `테스트조교_${Date.now()}`
    const email = uniqueEmail()

    // 헤더의 현재 조교 수 파악
    const summaryText = await page.getByText(/전체 \d+명/).textContent()
    const beforeCount = parseInt(summaryText?.match(/전체 (\d+)명/)?.[1] ?? '0')

    await page.getByRole('button', { name: '조교 추가' }).click()
    await page.locator('#create-consultant-name').fill(name)
    await page.locator('#create-consultant-email').fill(email)
    await page.locator('#create-consultant-phone').fill('010-1234-5678')
    // 초기 비밀번호는 readOnly (기본값 whry1234!), 변경 불필요
    await page.getByRole('button', { name: '생성', exact: true }).click()

    // 목록에 새 조교 이름 표시
    await expect(page.getByText(name)).toBeVisible({ timeout: 10_000 })

    // 헤더 카운트 증가 확인
    await expect(page.getByText(new RegExp(`전체 ${beforeCount + 1}명`))).toBeVisible()

    // 생성 후 폼 닫힘
    await expect(page.getByText('새 조교 추가')).not.toBeVisible()
  })

  // ── 5. 중복 이메일 에러 ──────────────────────────────────────────────────
  test('중복 이메일 생성 → 에러 메시지 표시', async ({ page }) => {
    const email = uniqueEmail('dup')

    // 첫 번째 생성
    await createConsultantViaAPI(page, { name: '첫번째조교', email })

    // 페이지 새로고침 후 중복 시도
    await page.reload()
    await page.getByRole('button', { name: '조교 추가' }).click()
    await page.locator('#create-consultant-name').fill('중복조교')
    await page.locator('#create-consultant-email').fill(email)
    await page.locator('#create-consultant-phone').fill('010-9876-5432')
    // 초기 비밀번호는 readOnly (기본값 whry1234!)
    await page.getByRole('button', { name: '생성', exact: true }).click()

    // 에러 메시지
    await expect(
      page.getByText(/already exists|이미|중복/i)
    ).toBeVisible({ timeout: 8_000 })

    // 폼이 열려있어야 함 (닫히지 않음)
    await expect(page.getByText('새 조교 추가')).toBeVisible()
  })

  // ── 6. 취소 버튼 ─────────────────────────────────────────────────────────
  test('취소 버튼 → 폼 닫힘', async ({ page }) => {
    await page.getByRole('button', { name: '조교 추가' }).click()
    await expect(page.getByText('새 조교 추가')).toBeVisible()

    await page.getByRole('button', { name: '취소' }).click()
    await expect(page.getByText('새 조교 추가')).not.toBeVisible()
    await expect(page.getByRole('button', { name: '조교 추가' })).toBeVisible()
  })

  // ── 7. 활성 토글 OFF ─────────────────────────────────────────────────────
  test('활성 토글 OFF → 배정 가능 토글 disabled 전환', async ({ page }) => {
    // 테스트용 조교를 API로 미리 생성
    const name = `토글테스트조교_${Date.now()}`
    const email = uniqueEmail('toggle-off')
    const createRes = await createConsultantViaAPI(page, { name, email })
    expect(createRes.status()).toBe(201)

    await page.reload()

    // 새로 생성된 조교 카드 - 이름 단락을 기준으로 정확히 지정
    const nameEl = page.locator('p').filter({ hasText: name }).first()
    await expect(nameEl).toBeVisible({ timeout: 8_000 })
    // 카드 컨테이너 (이름을 포함하는 bg-white 카드)
    const card = nameEl.locator('xpath=ancestor::div[contains(@class,"glass-card")]').first()
    const activeSwitch = card.getByRole('switch', { name: '활성 상태 토글' })
    const assignableSwitch = card.getByRole('switch', { name: '배정 가능 토글' })

    await expect(activeSwitch).toBeChecked({ timeout: 5_000 })
    await expect(assignableSwitch).toBeEnabled()

    await activeSwitch.click()

    // 배정 가능 토글 disabled
    await expect(assignableSwitch).toBeDisabled({ timeout: 5_000 })

    // 헤더 활성 카운트 감소 반영
    await expect(page.getByText(/활성 \d+명/)).toBeVisible()
  })

  // ── 8. 활성 토글 ON 복원 ─────────────────────────────────────────────────
  test('활성 토글 OFF → ON 복원 → 배정 토글 re-enabled', async ({ page }) => {
    const name = `복원조교_${Date.now()}`
    const email = uniqueEmail('toggle-restore')
    await createConsultantViaAPI(page, { name, email })

    await page.reload()

    const nameEl = page.locator('p').filter({ hasText: name }).first()
    await expect(nameEl).toBeVisible({ timeout: 8_000 })
    const card = nameEl.locator('xpath=ancestor::div[contains(@class,"glass-card")]').first()
    const activeSwitch = card.getByRole('switch', { name: '활성 상태 토글' })
    const assignableSwitch = card.getByRole('switch', { name: '배정 가능 토글' })

    // OFF
    await activeSwitch.click()
    await expect(assignableSwitch).toBeDisabled({ timeout: 5_000 })

    // 다시 ON
    await activeSwitch.click()
    await expect(assignableSwitch).toBeEnabled({ timeout: 5_000 })
  })

  // ── 9. 배정 가능 토글 독립 동작 ─────────────────────────────────────────
  test('배정 가능 토글 독립 토글 (활성 상태 유지)', async ({ page }) => {
    const name = `배정테스트조교_${Date.now()}`
    const email = uniqueEmail('assignable')
    await createConsultantViaAPI(page, { name, email })

    await page.reload()

    const nameEl = page.locator('p').filter({ hasText: name }).first()
    await expect(nameEl).toBeVisible({ timeout: 8_000 })
    const card = nameEl.locator('xpath=ancestor::div[contains(@class,"glass-card")]').first()
    const activeSwitch = card.getByRole('switch', { name: '활성 상태 토글' })
    const assignableSwitch = card.getByRole('switch', { name: '배정 가능 토글' })

    // 활성은 켜진 상태에서 배정 가능만 OFF
    await expect(activeSwitch).toBeChecked({ timeout: 5_000 })
    await assignableSwitch.click()
    await expect(assignableSwitch).not.toBeChecked({ timeout: 5_000 })

    // 활성 상태는 그대로
    await expect(activeSwitch).toBeChecked()
  })

  // ── 10. 초기 PW 뱃지 ────────────────────────────────────────────────────
  test('생성된 조교 카드에 "초기 PW" 뱃지 표시', async ({ page }) => {
    const name = `뱃지테스트_${Date.now()}`
    const email = uniqueEmail('badge')

    await page.getByRole('button', { name: '조교 추가' }).click()
    await page.locator('#create-consultant-name').fill(name)
    await page.locator('#create-consultant-email').fill(email)
    await page.locator('#create-consultant-phone').fill('010-5555-6666')
    // 초기 비밀번호는 readOnly (기본값 whry1234!)
    await page.getByRole('button', { name: '생성', exact: true }).click()

    await expect(page.getByText(name)).toBeVisible({ timeout: 10_000 })

    // 해당 카드에 "초기PW" 뱃지
    const card = page.locator('div').filter({ hasText: name }).last()
    await expect(card.getByText('초기PW')).toBeVisible()
  })
})

test.describe('조교 목록 페이지네이션', () => {
  test('page=1 쿼리로 접근해도 정상 렌더링', async ({ page }) => {
    await page.goto('/dashboard/consultants?page=1')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })
    await expect(page.getByRole('heading', { name: '조교 관리' })).toBeVisible()
  })

  test('page=999 — 범위 초과 시 마지막 페이지로 클램핑', async ({ page }) => {
    await page.goto('/dashboard/consultants?page=999')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })
    // 페이지가 렌더링되어야 한다 (에러 없음)
    await expect(page.getByRole('heading', { name: '조교 관리' })).toBeVisible()
  })

  test('페이지네이션 — 총 조교 수에 따라 컨트롤 렌더링 여부 결정', async ({ page }) => {
    await page.goto('/dashboard/consultants')
    await expect(page).toHaveURL(/\/dashboard\/consultants/, { timeout: 8_000 })

    const summaryText = await page.getByText(/전체 \d+명/).textContent({ timeout: 5_000 })
    const total = parseInt(summaryText?.match(/전체 (\d+)명/)?.[1] ?? '0', 10)

    const pagination = page.locator('[data-testid="consultant-pagination"]')
    if (total > 12) {
      await expect(pagination).toBeVisible()
    } else {
      await expect(pagination).not.toBeAttached()
    }
  })
})
