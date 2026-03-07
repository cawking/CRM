'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export default function BulkConfirmButton({ eligibleCount }: { eligibleCount: number }) {
  const [loading, setLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const router = useRouter()
  const t = useTranslations('settlements')

  if (eligibleCount === 0) return null

  async function handleConfirm() {
    setShowConfirm(false)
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
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={loading}
        className="text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
      >
        {loading ? t('bulkProcessing') : t('bulkConfirm', { count: eligibleCount })}
      </button>

      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          style={{ overscrollBehavior: 'contain' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowConfirm(false) }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-confirm-title"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
            <h3 id="bulk-confirm-title" className="text-base font-bold text-gray-900 mb-2">
              {t('bulkConfirmTitle', { count: eligibleCount })}
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              {t('bulkConfirmDesc', { count: eligibleCount })}
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleConfirm}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 rounded-lg transition-colors"
              >
                {t('bulkConfirmOk')}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 rounded-lg transition-colors"
              >
                {t('bulkConfirmCancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
