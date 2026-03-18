/**
 * 비밀번호 복잡도 검증 유틸리티
 *
 * 규칙:
 * - 최소 8자 이상
 * - 대문자 1자 이상
 * - 소문자 1자 이상
 * - 숫자 1자 이상
 * - 특수문자 1자 이상 (!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?)
 */

const PASSWORD_MIN_LENGTH = 8
const PASSWORD_RULES = [
  { regex: /[A-Z]/, message: 'uppercase letter' },
  { regex: /[a-z]/, message: 'lowercase letter' },
  { regex: /[0-9]/, message: 'number' },
  { regex: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, message: 'special character' },
] as const

export interface PasswordValidationResult {
  valid: boolean
  error: string | null
}

export function validatePassword(password: string): PasswordValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { valid: false, error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` }
  }

  for (const rule of PASSWORD_RULES) {
    if (!rule.regex.test(password)) {
      return { valid: false, error: `Password must contain at least one ${rule.message}` }
    }
  }

  return { valid: true, error: null }
}
