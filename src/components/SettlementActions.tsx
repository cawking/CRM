'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

interface Props {
  id: string
  status: string
}

export default function SettlementActions({ id, status }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const t = useTranslations('settlements')

  async function handleAction(newStatus: 'CONFIRMED' | 'PAID') {
    setLoading(true)
    try {
      const res = await fetch(`/api/settlements/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        router.refresh()
      } else {
        const data = await res.json()
        alert(data.error ?? t('actionFailed'))
      }
    } catch {
      alert(t('networkError'))
    } finally {
      setLoading(false)
    }
  }

  if (status === 'PENDING') {
    return (
      <button
        onClick={() => handleAction('CONFIRMED')}
        disabled={loading}
        className="text-[15px] px-2 py-1 rounded font-medium disabled:opacity-50 transition-colors"
        style={{ background: 'rgba(56,189,248,0.15)', color: 'var(--aurora-sky)' }}
      >
        {loading ? t('actionProcessing') : t('actionConfirm')}
      </button>
    )
  }

  if (status === 'CONFIRMED') {
    return (
      <button
        onClick={() => handleAction('PAID')}
        disabled={loading}
        className="text-[15px] px-2 py-1 rounded font-medium disabled:opacity-50 transition-colors"
        style={{ background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }}
      >
        {loading ? t('actionProcessing') : t('actionPaid')}
      </button>
    )
  }

  return null
}
