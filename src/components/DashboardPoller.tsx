'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

const INTERVAL_MS = 30_000

export default function DashboardPoller() {
  const router = useRouter()
  const t = useTranslations('dashboard')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    setLastUpdated(new Date())

    const id = setInterval(() => {
      router.refresh()
      setLastUpdated(new Date())
    }, INTERVAL_MS)

    return () => clearInterval(id)
  }, [router])

  const timeStr = lastUpdated
    ? lastUpdated.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '—'

  return (
    <p
      className="text-[15px] tabular-nums"
      style={{ color: 'var(--aurora-text-muted)' }}
      aria-label={t('lastUpdatedLabel')}
      data-testid="dashboard-poller"
    >
      {t('lastUpdated', { time: timeStr })}
    </p>
  )
}
