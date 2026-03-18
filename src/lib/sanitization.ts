/**
 * 보안을 위한 입력값 sanitization 유틸리티
 * XSS(Cross-Site Scripting) 공격 방지
 */

/**
 * HTML 특수문자를 이스케이프하여 XSS 공격 방지
 */
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return ''

  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;')
}

/**
 * SQL Injection 방지를 위한 기본 sanitization
 * Prisma를 사용하므로 대부분 자동 처리되지만, 추가 보안 레이어
 */
export function sanitizeSqlInput(input: string | null | undefined): string {
  if (!input) return ''

  return String(input)
    .replace(/'/g, "''")
    .replace(/;/g, '')
    .replace(/--/g, '')
    .replace(/\/\*/g, '')
    .replace(/\*\//g, '')
}

/**
 * 이메일 형식 검증
 */
export function validateEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return pattern.test(email)
}

/**
 * 전화번호 형식 검증 (한국 전화번호)
 */
export function validatePhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  return cleaned.length === 10 || cleaned.length === 11
}

/**
 * URL 형식 검증
 */
export function validateUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/**
 * 안전한 JSON 파싱
 */
export function safeJsonParse<T>(json: string, defaultValue: T): T {
  try {
    return JSON.parse(json)
  } catch {
    return defaultValue
  }
}

/**
 * 입력값 길이 제한 검증
 */
export function validateLength(input: string, min: number, max: number): boolean {
  const length = input.trim().length
  return length >= min && length <= max
}

/**
 * 화이트리스트 기반 문자 검증
 */
export function validateWhitelist(input: string, pattern: RegExp): boolean {
  return pattern.test(input)
}

/**
 * 일반 텍스트 입력 sanitization
 */
export function sanitizeText(input: string | null | undefined, maxLength?: number): string {
  if (!input) return ''

  let sanitized = sanitizeHtml(input).trim()

  if (maxLength && sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength)
  }

  return sanitized
}

/**
 * 파일명 sanitization
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '_')
    .substring(0, 255)
}