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
        className="text-[15px] px-4 py-2 rounded-lg font-medium transition disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
      >
        {loading ? t('bulkProcessing') : t('bulkConfirm', { count: eligibleCount })}
      </button>

      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', overscrollBehavior: 'contain' } as any}
          onClick={(e) => { if (e.target === e.currentTarget) setShowConfirm(false) }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-confirm-title"
        >
          <div className="glass-card w-full max-w-sm mx-4 p-6">
            <h3 id="bulk-confirm-title" className="text-base font-bold mb-2" style={{ color: 'var(--aurora-text)' }}>
              {t('bulkConfirmTitle', { count: eligibleCount })}
            </h3>
            <p className="text-[15px] mb-5" style={{ color: 'var(--aurora-text-secondary)' }}>
              {t('bulkConfirmDesc', { count: eligibleCount })}
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleConfirm}
                className="flex-1 text-[15px] font-medium py-2 rounded-lg transition"
                style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
              >
                {t('bulkConfirmOk')}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 text-[15px] font-medium py-2 rounded-lg transition-colors"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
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
