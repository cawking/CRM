'use client'

import { useState } from 'react'

export default function ReferralCheckoutButton({ code }: { code: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/ref/${code}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? '결제를 다시 시도해 주세요.')
        return
      }
      if (data.url) {
        window.location.href = data.url
      }
    } catch {
      setError('네트워크 오류입니다. 인터넷 연결을 확인하고 다시 시도해 주세요.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-6 rounded-xl text-lg transition-colors"
      >
        {loading ? '처리 중…' : '결제하기'}
      </button>
      {error && (
        <p className="text-sm text-red-600 mt-2 text-center">{error}</p>
      )}
    </div>
  )
}
