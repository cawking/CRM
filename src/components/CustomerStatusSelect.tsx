'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  PENDING: { bg: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' },
  ACTIVE: { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' },
  UNASSIGNED: { bg: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' },
  CLOSED: { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' },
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

    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!res.ok) {
        setStatus(prev)
      } else {
        router.refresh()
      }
    } catch {
      setStatus(prev)
    } finally {
      setLoading(false)
    }
  }

  const statusStyle = STATUS_COLORS[status] ?? STATUS_COLORS.CLOSED

  return (
    <select
      value={status}
      onChange={handleChange}
      disabled={loading}
      aria-label={t('statusAriaLabel')}
      className="text-[15px] font-medium px-2.5 py-1 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 disabled:opacity-60 transition-colors"
      style={{
        background: statusStyle.bg,
        color: statusStyle.color,
        border: '1px solid transparent',
        '--tw-ring-color': 'var(--aurora-primary)',
      } as any}
    >
      {STATUS_KEYS.map((key) => (
        <option key={key} value={key}>
          {t(`status.${key}`)}
        </option>
      ))}
    </select>
  )
}
