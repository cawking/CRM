'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (newPassword !== confirm) {
      setError(t('mismatchError'))
      return
    }
    if (newPassword.length < 8) {
      setError(t('tooShortError'))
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
          <p className="text-sm font-bold" style={{ color: 'var(--aurora-amber)' }}>⚠️ 초기 비밀번호 변경 필요</p>
          <p className="text-xs mt-1" style={{ color: 'var(--aurora-text)' }}>보안을 위해 초기 비밀번호를 변경해야 합니다. 변경 전까지 다른 기능을 사용할 수 없습니다.</p>
          <p className="text-[10px] mt-2 px-2 py-1 rounded inline-block font-mono" style={{ background: 'rgba(0,0,0,0.2)' }}>
            초기 비밀번호: whry1234!
          </p>
        </div>
      )}

      {success ? (
        <div className="rounded-xl px-4 py-6 text-center" style={{ background: 'rgba(52, 211, 153, 0.15)', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
          <p className="font-medium" style={{ color: 'var(--aurora-emerald)' }}>{t('successMessage')}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--aurora-emerald)' }}>{t('successRedirect')}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="glass-card rounded-xl p-6 space-y-4" style={{ border: '1px solid var(--aurora-border)' }}>
          <div>
            <label htmlFor="settings-current-pw" className="block text-sm font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('currentPassword')}</label>
            <input
              id="settings-current-pw"
              type="password"
              name="current-password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            />
          </div>

          <div>
            <label htmlFor="settings-new-pw" className="block text-sm font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('newPassword')}</label>
            <input
              id="settings-new-pw"
              type="password"
              name="new-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t('newPasswordPlaceholder')}
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            />
          </div>

          <div>
            <label htmlFor="settings-confirm-pw" className="block text-sm font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('confirmPassword')}</label>
            <input
              id="settings-confirm-pw"
              type="password"
              name="confirm-password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            />
          </div>

          {error && (
            <p className="text-sm rounded-lg px-3 py-2" style={{ color: 'var(--aurora-rose)', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full disabled:opacity-50 font-medium py-2.5 rounded-lg transition-colors text-sm"
            style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
          >
            {loading ? t('changing') : t('changeButton')}
          </button>
        </form>
      )}
    </div>
  )
}
