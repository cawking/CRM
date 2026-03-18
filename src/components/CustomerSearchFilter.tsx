'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useCallback } from 'react'

const CALL_STATUSES = ['성공(3분 이상)', '부재', '거절', '재통화', 'DCA/결번', '세미나결제']

export default function CustomerSearchFilter({
  translations: t,
}: {
  translations: Record<string, string>
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(window.location.search)
      for (const [key, value] of Object.entries(updates)) {
        if (value == null || value === '') params.delete(key)
        else params.set(key, value)
      }
      params.delete('page')
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname]
  )

  function handleSearch() { updateParams({ q: query || null }) }
  function handleReset() { setQuery(''); router.push(pathname) }
  function handleExportCSV() {
    const params = new URLSearchParams(window.location.search)
    window.open(`/api/customers/export?${params.toString()}`, '_blank')
  }

  const currentCallStatus = searchParams.get('callStatus') ?? ''
  const currentAvailDate = searchParams.get('consultAvailDate') ?? ''
  const currentAvailTime = searchParams.get('consultAvailTime') ?? ''

  const chipActive = { background: 'var(--aurora-primary)', color: '#fff' }
  const chipInactive = { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }

  return (
    <div className="glass-card p-4 mb-4">
      {/* Search bar */}
      <div className="flex gap-2 mb-3">
        <input
          type="text" name="q"
          aria-label={t.searchPlaceholder ?? '고객 검색'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder={t.searchPlaceholder ?? '이름, 연락처, 메모 등 검색…'}
          className="flex-1 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
        />
        <button
          onClick={handleSearch}
          className="text-sm px-4 py-2 rounded-xl font-medium cursor-pointer transition-colors"
          style={{ background: 'var(--aurora-primary)', color: '#fff' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-primary-dark)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--aurora-primary)' }}
        >
          {t.search ?? '검색'}
        </button>
        <button
          onClick={handleReset}
          className="text-sm px-3 py-2 rounded-xl cursor-pointer transition-colors"
          style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)', background: 'transparent' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)'; e.currentTarget.style.color = 'var(--aurora-text)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--aurora-text-secondary)' }}
        >
          {t.reset ?? '초기화'}
        </button>
        <button
          onClick={handleExportCSV}
          className="text-sm px-3 py-2 rounded-xl cursor-pointer transition-colors"
          style={{ border: '1px solid rgba(52,211,153,0.2)', color: 'var(--aurora-emerald)', background: 'transparent' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-emerald-glow)'; e.currentTarget.style.borderColor = 'var(--aurora-emerald)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(52,211,153,0.2)' }}
        >
          {t.csvExport ?? 'CSV ↓'}
        </button>
      </div>

      {/* Call status filter */}
      <div className="flex flex-wrap gap-1.5">
        <span className="text-xs self-center mr-1" style={{ color: 'var(--aurora-text-muted)' }}>{t.callStatusLabel ?? '통화상태:'}</span>
        <button onClick={() => updateParams({ callStatus: null })} className="text-xs px-2.5 py-1 rounded-full transition-colors" style={!currentCallStatus ? chipActive : chipInactive}>
          {t.all ?? '전체'}
        </button>
        {CALL_STATUSES.map((cs) => (
          <button key={cs} onClick={() => updateParams({ callStatus: cs })} className="text-xs px-2.5 py-1 rounded-full transition-colors" style={currentCallStatus === cs ? chipActive : chipInactive}>
            {cs}
          </button>
        ))}
        <button onClick={() => updateParams({ callStatus: '__none__' })} className="text-xs px-2.5 py-1 rounded-full transition-colors" style={currentCallStatus === '__none__' ? chipActive : chipInactive}>
          {t.noCall ?? '미통화'}
        </button>
      </div>

      {/* Date/time filters */}
      <div className="flex flex-wrap gap-4 mt-3 pt-3" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        <div className="flex items-center gap-1.5">
          <span className="text-xs mr-1" style={{ color: 'var(--aurora-text-muted)' }}>{t.availDateLabel ?? '상담일정:'}</span>
          {[
            { label: t.all ?? '전체', value: '' },
            { label: t.weekday ?? '평일', value: '평일' },
            { label: t.weekend ?? '주말', value: '주말' },
          ].map((opt) => (
            <button key={opt.value} onClick={() => updateParams({ consultAvailDate: opt.value || null })} className="text-xs px-2.5 py-1 rounded-full transition-colors"
              style={currentAvailDate === opt.value ? { background: 'rgba(129,140,248,0.2)', color: 'var(--aurora-primary-light)' } : chipInactive}>
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs mr-1" style={{ color: 'var(--aurora-text-muted)' }}>{t.availTimeLabel ?? '시간대:'}</span>
          {[
            { label: t.all ?? '전체', value: '' },
            { label: t.morning ?? '오전', value: '오전' },
            { label: t.afternoon ?? '오후', value: '오후' },
          ].map((opt) => (
            <button key={opt.value} onClick={() => updateParams({ consultAvailTime: opt.value || null })} className="text-xs px-2.5 py-1 rounded-full transition-colors"
              style={currentAvailTime === opt.value ? { background: 'rgba(129,140,248,0.2)', color: 'var(--aurora-primary-light)' } : chipInactive}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
