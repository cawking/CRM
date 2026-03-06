'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  id: string
  status: string
}

export default function SettlementActions({ id, status }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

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
        alert(data.error ?? '처리에 실패했습니다.')
      }
    } catch {
      alert('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'PENDING') {
    return (
      <button
        onClick={() => handleAction('CONFIRMED')}
        disabled={loading}
        className="text-xs px-2 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded font-medium disabled:opacity-50 transition-colors"
      >
        {loading ? '처리 중...' : '확정'}
      </button>
    )
  }

  if (status === 'CONFIRMED') {
    return (
      <button
        onClick={() => handleAction('PAID')}
        disabled={loading}
        className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded font-medium disabled:opacity-50 transition-colors"
      >
        {loading ? '처리 중...' : '지급 완료'}
      </button>
    )
  }

  return null
}
