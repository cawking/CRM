'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export default function BulkConfirmButton({ eligibleCount }: { eligibleCount: number }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const t = useTranslations('settlements')

  if (eligibleCount === 0) return null

  async function handleClick() {
    setLoading(true)
    try {
      const res = await fetch('/api/settlements/confirm-eligible', { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        alert(t('bulkSuccess', { count: data.confirmed }))
        router.refresh()
      } else {
        alert(t('bulkFailed'))
      }
    } catch {
      alert(t('networkError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
    >
      {loading ? t('bulkProcessing') : t('bulkConfirm', { count: eligibleCount })}
    </button>
  )
}
