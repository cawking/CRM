'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'text-yellow-700 bg-yellow-50 border-yellow-300',
  ACTIVE: 'text-green-700 bg-green-50 border-green-300',
  UNASSIGNED: 'text-red-700 bg-red-50 border-red-300',
  CLOSED: 'text-gray-600 bg-gray-50 border-gray-300',
}

const STATUS_KEYS = ['PENDING', 'ACTIVE', 'UNASSIGNED', 'CLOSED'] as const

export default function CustomerStatusSelect({
  customerId,
  currentStatus,
}: {
  customerId: string
  currentStatus: string
}) {
  const router = useRouter()
  const t = useTranslations('customers')
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newStatus = e.target.value
    if (newStatus === status) return

    const prev = status
    setStatus(newStatus)
    setLoading(true)

    const res = await fetch(`/api/customers/${customerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })

    setLoading(false)

    if (!res.ok) {
      setStatus(prev)
    } else {
      router.refresh()
    }
  }

  const colorClass = STATUS_COLORS[status] ?? 'text-gray-600 bg-gray-50 border-gray-300'

  return (
    <select
      value={status}
      onChange={handleChange}
      disabled={loading}
      aria-label={t('statusAriaLabel')}
      className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 transition-colors ${colorClass}`}
    >
      {STATUS_KEYS.map((key) => (
        <option key={key} value={key}>
          {t(`status.${key}`)}
        </option>
      ))}
    </select>
  )
}
