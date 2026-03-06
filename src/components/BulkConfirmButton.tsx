'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function BulkConfirmButton({ eligibleCount }: { eligibleCount: number }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  if (eligibleCount === 0) return null

  async function handleClick() {
    setLoading(true)
    try {
      const res = await fetch('/api/settlements/confirm-eligible', { method: 'POST' })
      if (res.ok) {
        const data = await res.json()
        alert(`${data.confirmed}건이 확정 처리되었습니다.`)
        router.refresh()
      } else {
        alert('일괄 확정에 실패했습니다.')
      }
    } catch {
      alert('네트워크 오류가 발생했습니다.')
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
      {loading ? '처리 중...' : `지급 대상 일괄 확정 (${eligibleCount}건)`}
    </button>
  )
}
