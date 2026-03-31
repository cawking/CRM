interface EnvRule {
  name: string
  required: boolean
  validate?: (value: string) => boolean
  message?: string
}

const ENV_RULES: EnvRule[] = [
  {
    name: 'DATABASE_URL',
    required: true,
    validate: (v) => v.startsWith('postgresql://'),
    message: 'DATABASE_URL은 postgresql://로 시작해야 합니다',
  },
  {
    name: 'NEXTAUTH_SECRET',
    required: true,
    validate: (v) => v.length >= 16,
    message: 'NEXTAUTH_SECRET은 최소 16자 이상이어야 합니다',
  },
  {
    name: 'NEXTAUTH_URL',
    required: true,
    validate: (v) => v.startsWith('http://') || v.startsWith('https://'),
    message: 'NEXTAUTH_URL은 유효한 URL이어야 합니다',
  },
  { name: 'LINKCELL_WEBHOOK_SECRET', required: false },
  { name: 'STRIPE_SECRET_KEY', required: false },
  { name: 'STRIPE_WEBHOOK_SECRET', required: false },
]

export function validateEnv(): void {
  const errors: string[] = []

  for (const rule of ENV_RULES) {
    const value = process.env[rule.name]

    if (!value) {
      if (rule.required) {
        errors.push(`필수 환경변수 ${rule.name}이(가) 설정되지 않았습니다`)
      } else {
        console.warn(`[env-check] 선택 환경변수 ${rule.name}이(가) 설정되지 않았습니다`)
      }
      continue
    }

    if (rule.validate && !rule.validate(value)) {
      errors.push(rule.message || `${rule.name} 값이 유효하지 않습니다`)
    }
  }

  if (errors.length > 0) {
    throw new Error(`환경변수 검증 실패:\n${errors.join('\n')}`)
  }
}
