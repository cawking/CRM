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
          className="text-sm text-red-600 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors"
        >
          {t('button')}
        </button>
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-600">{t('confirm')}</span>
      <button
        onClick={handleDelete}
        disabled={loading}
        className="text-sm text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-lg px-3 py-1.5 transition-colors"
      >
        {loading ? t('deleting') : t('confirmButton')}
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
      >
        {t('cancelButton')}
      </button>
    </div>
  )
}
