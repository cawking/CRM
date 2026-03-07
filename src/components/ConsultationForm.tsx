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

    const res = await fetch(`/api/customers/${customerId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    })

    setLoading(false)

    if (!res.ok) {
      setError(t('saveFailed'))
      return
    }

    setContent('')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm font-medium text-gray-700 mb-3">{t('newMemo')}</p>
      <textarea
        name="content"
        aria-label={t('newMemo')}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        placeholder={t('placeholder')}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
      />
      <div aria-live="polite">
        {error && (
          <p className="text-sm text-red-600 mt-2">{error}</p>
        )}
      </div>
      <div className="flex justify-end mt-3">
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {loading ? t('adding') : t('addButton')}
        </button>
      </div>
    </form>
  )
}
