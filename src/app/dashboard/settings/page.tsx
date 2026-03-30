'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { validatePassword, PASSWORD_REQUIREMENTS } from '@/lib/password'

export default function SettingsPage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const t = useTranslations('settings')
  const user = session?.user as any

  const mustChange = user?.mustChangePassword ?? false
  const fromLogin = searchParams.get('mustChangePassword') === 'true'

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Vercel Best Practice: rerender-derived-state-no-effect - useEffect 대신 렌더링 중 계산
  const passwordValidation = newPassword ? validatePassword(newPassword, 'ko') : { valid: true, error: null }
  const passwordError = passwordValidation.error

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // 비밀번호 복잡도 검증
    const validation = validatePassword(newPassword, 'ko')
    if (!validation.valid) {
      setError(validation.error)
      return
    }

    if (newPassword !== confirm) {
      setError('비밀번호가 일치하지 않습니다')
      return
    }

    setLoading(true)
    const res = await fetch('/api/me/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    setLoading(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('changeFailed'))
      return
    }

    await update({ mustChangePassword: false })
    setSuccess(true)

    setTimeout(() => router.push('/dashboard'), 1500)
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold tracking-tight gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>

      {mustChange && (
        <div className="mb-6 rounded-xl px-4 py-3" style={{ background: 'rgba(234, 179, 8, 0.15)', border: '1px solid rgba(234, 179, 8, 0.3)' }}>
          <p className="text-[15px] font-bold" style={{ color: 'var(--aurora-amber)' }}>⚠️ 초기 비밀번호 변경 필요</p>
          <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text)' }}>
            {user?.role === 'CONSULTANT' ?
              '보안을 위해 초기 비밀번호를 변경해야 합니다. 변경 전까지 다른 기능을 사용할 수 없습니다.' :
              '초기 비밀번호를 사용 중입니다. 보안을 위해 변경을 권장합니다.'
            }
          </p>
          {user?.role === 'CONSULTANT' && (
            <p className="text-[10px] mt-2 px-2 py-1 rounded inline-block font-mono" style={{ background: 'rgba(0,0,0,0.2)' }}>
              초기 비밀번호: whry1234!
            </p>
          )}
        </div>
      )}

      {success ? (
        <div className="rounded-xl px-4 py-6 text-center" style={{ background: 'rgba(52, 211, 153, 0.15)', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
          <p className="font-medium" style={{ color: 'var(--aurora-emerald)' }}>{t('successMessage')}</p>
          <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-emerald)' }}>{t('successRedirect')}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card rounded-xl p-6 space-y-4" style={{ border: '1px solid var(--aurora-border)' }}>
          <div>
            <label htmlFor="settings-current-pw" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('currentPassword')}</label>
            <input
              id="settings-current-pw"
              type="password"
              name="current-password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
              aria-required="true"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            />
          </div>

          <div>
            <label htmlFor="settings-new-pw" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('newPassword')}</label>
            <input
              id="settings-new-pw"
              type="password"
              name="new-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="새 비밀번호 입력"
              className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
              aria-required="true"
              aria-invalid={!!passwordError}
              aria-describedby="password-requirements password-error"
              style={{
                background: 'var(--aurora-surface-3)',
                border: passwordError ? '1px solid var(--aurora-rose)' : '1px solid var(--aurora-border)',
                color: 'var(--aurora-text)',
                '--tw-ring-color': passwordError ? 'var(--aurora-rose)' : 'var(--aurora-primary)'
              } as any}
            />
            {/* 비밀번호 규칙 표시 */}
            <div className="mt-2 space-y-1" id="password-requirements">
              <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>
                🔐 비밀번호 규칙:
              </p>
              <ul className="text-[15px] space-y-0.5 ml-4" role="list">
                {PASSWORD_REQUIREMENTS.ko.map((req, i) => (
                  <li key={i} className="flex items-start">
                    <span style={{
                      color: newPassword && i === 0 && newPassword.length >= 8 ? 'var(--aurora-emerald)' :
                             newPassword && i === 1 && /[A-Z]/.test(newPassword) ? 'var(--aurora-emerald)' :
                             newPassword && i === 2 && /[a-z]/.test(newPassword) ? 'var(--aurora-emerald)' :
                             newPassword && i === 3 && /[0-9]/.test(newPassword) ? 'var(--aurora-emerald)' :
                             newPassword && i === 4 && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) ? 'var(--aurora-emerald)' :
                             'var(--aurora-text-muted)'
                    }}>
                      {newPassword && (
                        (i === 0 && newPassword.length >= 8) ||
                        (i === 1 && /[A-Z]/.test(newPassword)) ||
                        (i === 2 && /[a-z]/.test(newPassword)) ||
                        (i === 3 && /[0-9]/.test(newPassword)) ||
                        (i === 4 && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword))
                      ) ? '✓ ' : '• '}
                      {req}
                    </span>
                  </li>
                ))}
              </ul>
              {passwordError && (
                <p id="password-error" className="text-[15px] mt-2" role="alert" style={{ color: 'var(--aurora-rose)' }}>
                  ⚠️ {passwordError}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="settings-confirm-pw" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('confirmPassword')}</label>
            <input
              id="settings-confirm-pw"
              type="password"
              name="confirm-password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            />
          </div>

          {error && (
            <p className="text-[15px] rounded-lg px-3 py-2" style={{ color: 'var(--aurora-rose)', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="w-full disabled:opacity-50 font-medium py-2.5 rounded-lg transition-colors text-[15px]"
            style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
          >
            {loading ? t('changing') : t('changeButton')}
          </button>
        </form>
      )}
    </div>
  )
}
