import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // DB 상태 공유로 순차 실행
  workers: 1,           // dev 서버 부하 방지용 완전 순차 실행
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1, // 로컬에서도 1회 재시도로 flaky 방지
  timeout: 60_000,                 // 테스트 타임아웃 60초
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    navigationTimeout: 30_000,     // 페이지 네비게이션 타임아웃
    actionTimeout: 10_000,         // 액션(클릭 등) 타임아웃
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // 공유 storageState 생성 (로그인 1회)
    {
      name: 'setup',
      testMatch: '**/e2e/helpers/global-setup.ts',
    },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/admin.json',
      },
      dependencies: ['setup'],
    },
    // 인증 불필요 테스트 (로그인 페이지 등)
    {
      name: 'chromium-unauthenticated',
      use: { ...devices['Desktop Chrome'] },
      testMatch: '**/e2e/auth.spec.ts',
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
