'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export default function SettingsPage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const t = useTranslations('settings')
  const user = session?.user as any

  const mustChange = user?.mustChangePassword ?? false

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
      <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('title')}</h1>

      {mustChange && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
          <p className="text-sm text-yellow-800 font-medium">{t('mustChangeTitle')}</p>
          <p className="text-xs text-yellow-700 mt-0.5">{t('mustChangeDetail')}</p>
        </div>
      )}

      {success ? (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-6 text-center">
          <p className="text-green-700 font-medium">{t('successMessage')}</p>
          <p className="text-sm text-green-600 mt-1">{t('successRedirect')}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div>
            <label htmlFor="settings-current-pw" className="block text-sm font-medium text-gray-700 mb-1">{t('currentPassword')}</label>
            <input
              id="settings-current-pw"
              type="password"
              name="current-password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="settings-new-pw" className="block text-sm font-medium text-gray-700 mb-1">{t('newPassword')}</label>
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
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="settings-confirm-pw" className="block text-sm font-medium text-gray-700 mb-1">{t('confirmPassword')}</label>
            <input
              id="settings-confirm-pw"
              type="password"
              name="confirm-password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 rounded-lg transition-colors text-sm"
          >
            {loading ? t('changing') : t('changeButton')}
          </button>
        </form>
      )}
    </div>
  )
}
