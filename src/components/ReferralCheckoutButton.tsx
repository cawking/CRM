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
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? '결제를 다시 시도해 주세요.')
        return
      }
      const data = await res.json()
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
        className="w-full font-semibold py-3 px-6 rounded-xl text-lg transition disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}
      >
        {loading ? '처리 중…' : '결제하기'}
      </button>
      {error && (
        <p className="text-[15px] mt-2 text-center" style={{ color: 'var(--aurora-rose)' }}>{error}</p>
      )}
    </div>
  )
}
