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
  { regex: /[A-Z]/, message: 'uppercase letter', messageKr: '대문자' },
  { regex: /[a-z]/, message: 'lowercase letter', messageKr: '소문자' },
  { regex: /[0-9]/, message: 'number', messageKr: '숫자' },
  { regex: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, message: 'special character', messageKr: '특수문자 (!@#$%^&*() 등)' },
] as const

export interface PasswordValidationResult {
  valid: boolean
  error: string | null
}

export function validatePassword(password: string, locale: 'ko' | 'en' = 'ko'): PasswordValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      error: locale === 'ko'
        ? `비밀번호는 최소 ${PASSWORD_MIN_LENGTH}자 이상이어야 합니다`
        : `Password must be at least ${PASSWORD_MIN_LENGTH} characters`
    }
  }

  for (const rule of PASSWORD_RULES) {
    if (!rule.regex.test(password)) {
      return {
        valid: false,
        error: locale === 'ko'
          ? `비밀번호는 최소 1개 이상의 ${rule.messageKr}를 포함해야 합니다`
          : `Password must contain at least one ${rule.message}`
      }
    }
  }

  return { valid: true, error: null }
}

export const PASSWORD_REQUIREMENTS = {
  ko: [
    '최소 8자 이상',
    '대문자 1개 이상 포함 (A-Z)',
    '소문자 1개 이상 포함 (a-z)',
    '숫자 1개 이상 포함 (0-9)',
    '특수문자 1개 이상 포함 (!@#$%^&* 등)',
  ],
  en: [
    'At least 8 characters',
    'At least one uppercase letter (A-Z)',
    'At least one lowercase letter (a-z)',
    'At least one number (0-9)',
    'At least one special character (!@#$%^&* etc)',
  ]
}
