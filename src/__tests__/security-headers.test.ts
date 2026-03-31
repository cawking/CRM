import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('보안 헤더 설정', () => {
  const configContent = fs.readFileSync(
    path.resolve(__dirname, '../../next.config.ts'),
    'utf-8'
  )

  it('CSP에 unsafe-eval이 포함되지 않아야 함', () => {
    const scriptSrcMatch = configContent.match(/script-src[^"]*/)
    expect(scriptSrcMatch).toBeTruthy()
    expect(scriptSrcMatch![0]).not.toContain('unsafe-eval')
  })

  it('CSP에 base-uri self가 포함되어야 함', () => {
    expect(configContent).toContain("base-uri 'self'")
  })

  it('X-Frame-Options이 DENY로 설정되어야 함', () => {
    expect(configContent).toContain("'X-Frame-Options', value: 'DENY'")
  })

  it('Strict-Transport-Security가 설정되어야 함', () => {
    expect(configContent).toContain('Strict-Transport-Security')
  })
})
