'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export default function ConsultationForm({ customerId }: { customerId: string }) {
  const router = useRouter()
  const t = useTranslations('consultationLog')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/customers/${customerId}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      if (!res.ok) {
        setError(t('saveFailed'))
        return
      }

      setContent('')
      router.refresh()
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card p-5">
      <p className="text-[15px] font-medium mb-3" style={{ color: 'var(--aurora-text-secondary)' }}>{t('newMemo')}</p>
      <textarea
        name="content"
        aria-label={t('newMemo')}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        placeholder={t('placeholder')}
        className="w-full rounded-lg px-4 py-2.5 text-[15px] resize-none focus:outline-none focus-visible:ring-2"
        style={{
          background: 'var(--aurora-surface-3)',
          border: '1px solid var(--aurora-border-strong)',
          color: 'var(--aurora-text)',
          '--tw-ring-color': 'var(--aurora-primary)',
        } as any}
      />
      <div aria-live="polite">
        {error && (
          <p className="text-[15px] mt-2" style={{ color: 'var(--aurora-rose)' }}>{error}</p>
        )}
      </div>
      <div className="flex justify-end mt-3">
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="text-[15px] font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {loading ? t('adding') : t('addButton')}
        </button>
      </div>
    </form>
  )
}
