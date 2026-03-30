'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { validateEmail } from '@/lib/sanitization'

export default function LoginPage() {
  const router = useRouter()
  const t = useTranslations('auth')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setEmailError(null)
    setPasswordError(null)

    const form = e.currentTarget
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()
    const password = (form.elements.namedItem('password') as HTMLInputElement).value

    // 클라이언트 측 검증
    let hasError = false

    if (!email) {
      setEmailError('이메일을 입력해주세요.')
      hasError = true
    } else if (!validateEmail(email)) {
      setEmailError('올바른 이메일 형식이 아닙니다.')
      hasError = true
    }

    if (!password) {
      setPasswordError('비밀번호를 입력해주세요.')
      hasError = true
    } else if (password.length < 4) {
      setPasswordError('비밀번호는 4자 이상이어야 합니다.')
      hasError = true
    }

    if (hasError) return

    setLoading(true)

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError(t('invalidCredentials'))
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: '#06060A' }}>
      {/* Grid pattern */}
      <div className="absolute inset-0 bg-grid-pattern" aria-hidden="true" />

      {/* Aurora blobs */}
      <div className="aurora-blob w-[500px] h-[500px] -top-40 -left-40 opacity-30" style={{ background: 'rgba(99, 102, 241, 0.15)' }} aria-hidden="true" />
      <div className="aurora-blob w-[400px] h-[400px] -bottom-32 -right-32 opacity-25" style={{ background: 'rgba(45, 212, 191, 0.12)', animationDelay: '-7s' }} aria-hidden="true" />
      <div className="aurora-blob w-[300px] h-[300px] top-1/3 right-1/4 opacity-20" style={{ background: 'rgba(251, 191, 36, 0.08)', animationDelay: '-14s' }} aria-hidden="true" />

      {/* Login card */}
      <div className="relative w-full max-w-[420px] mx-4 animate-slide-up">
        <div className="glass-card p-8 sm:p-10">
          {/* Logo */}
          <div className="mb-10 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-6 relative" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(45, 212, 191, 0.15))' }}>
              <div className="absolute inset-0 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(45, 212, 191, 0.2))', padding: '1px', mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)', maskComposite: 'exclude', WebkitMaskComposite: 'xor' as any }} />
              <svg className="w-8 h-8" style={{ color: 'var(--aurora-primary-light)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" role="img" aria-labelledby="login-icon-title">
                <title id="login-icon-title">사용자 로그인 아이콘</title>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
            <p className="text-sm mt-2" style={{ color: 'var(--aurora-text-secondary)' }}>{t('subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2" style={{ color: 'var(--aurora-text-secondary)' }}>
                {t('email')} <span aria-label="필수 항목" style={{ color: 'var(--aurora-rose)' }}>*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                aria-required="true"
                aria-invalid={emailError ? 'true' : 'false'}
                aria-describedby={emailError ? 'email-error' : undefined}
                className="w-full rounded-xl px-4 py-3 text-sm transition duration-200 focus:outline-none focus-visible:ring-2"
                style={{
                  background: 'var(--aurora-surface-3)',
                  border: emailError ? '1px solid var(--aurora-rose)' : '1px solid var(--aurora-border)',
                  color: 'var(--aurora-text)',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
                placeholder={t('emailPlaceholder')}
                onChange={() => setEmailError(null)}
              />
              {emailError && (
                <p id="email-error" role="alert" className="text-xs mt-1" style={{ color: 'var(--aurora-rose)' }}>
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2" style={{ color: 'var(--aurora-text-secondary)' }}>
                {t('password')} <span aria-label="필수 항목" style={{ color: 'var(--aurora-rose)' }}>*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                aria-required="true"
                aria-invalid={passwordError ? 'true' : 'false'}
                aria-describedby={passwordError ? 'password-error' : undefined}
                className="w-full rounded-xl px-4 py-3 text-sm transition duration-200 focus:outline-none focus-visible:ring-2"
                style={{
                  background: 'var(--aurora-surface-3)',
                  border: passwordError ? '1px solid var(--aurora-rose)' : '1px solid var(--aurora-border)',
                  color: 'var(--aurora-text)',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
                placeholder="••••••••"
                onChange={() => setPasswordError(null)}
              />
              {passwordError && (
                <p id="password-error" role="alert" className="text-xs mt-1" style={{ color: 'var(--aurora-rose)' }}>
                  {passwordError}
                </p>
              )}
            </div>

            {error && (
              <div role="alert" className="error-message text-sm rounded-xl px-4 py-3 animate-fade-in" style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251, 113, 133, 0.2)' }}>
                <p>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full font-semibold rounded-xl py-3 text-sm transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98] hover:brightness-110"
              style={{
                background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
                color: '#fff',
                boxShadow: '0 4px 20px rgba(99, 102, 241, 0.3)',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {t('loggingIn')}
                </span>
              ) : t('loginButton')}
            </button>
          </form>
        </div>

        <p className="text-center text-xs mt-8" style={{ color: 'var(--aurora-text-muted)' }}>&copy; 2026 CRM System</p>
      </div>
    </div>
  )
}
