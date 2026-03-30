'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export default function DeleteCustomerButton({ customerId }: { customerId: string }) {
  const router = useRouter()
  const t = useTranslations('deleteCustomer')
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/customers/${customerId}`, { method: 'DELETE' })
    setLoading(false)
    if (res.ok) {
      router.push('/dashboard/customers')
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('deleteFailed'))
      setConfirming(false)
    }
  }

  if (!confirming) {
    return (
      <div>
        <button
          onClick={() => setConfirming(true)}
          className="text-[15px] rounded-lg px-3 py-1.5 transition-colors"
          style={{ color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-rose-glow)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          aria-label={`Delete customer ${customerId}`}
          role="button"
        >
          {t('button')}
        </button>
        {error && <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-rose)' }} role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{t('confirm')}</span>
      <button
        onClick={handleDelete}
        disabled={loading}
        className="text-[15px] text-white rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50 hover:brightness-110"
        style={{ background: 'var(--aurora-rose)' }}
        aria-label="Confirm delete"
        aria-busy={loading}
      >
        {loading ? t('deleting') : t('confirmButton')}
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="text-[15px] rounded-lg px-3 py-1.5 transition-colors"
        style={{ color: 'var(--aurora-text-secondary)', border: '1px solid var(--aurora-border)' }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        aria-label="Cancel delete"
      >
        {t('cancelButton')}
      </button>
    </div>
  )
}
