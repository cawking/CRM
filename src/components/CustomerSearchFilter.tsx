'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useCallback } from 'react'

const CALL_STATUSES = ['성공(3분 이상)', '부재', '거절', '재통화', 'DCA/결번', '세미나결제']
const FILTER_COLUMNS = [
  { label: '전체 검색', value: 'all' },
  { label: '고객명', value: 'name' },
  { label: '연락처', value: 'phone' },
  { label: '멤버십 상태', value: 'membershipStatus' },
  { label: '담당조교', value: 'consultant' },
  { label: '세미나 희망일', value: 'seminarDate' },
  { label: '세미나결제', value: 'seminarPaid' },
  { label: '통화상태', value: 'callStatus' },
]

export default function CustomerSearchFilter({
  translations: t,
  total,
}: {
  translations: Record<string, string>
  total: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [filterColumn, setFilterColumn] = useState(searchParams.get('filterColumn') ?? 'all')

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

  function handleSearch() {
    updateParams({
      q: query || null,
      filterColumn: filterColumn !== 'all' ? filterColumn : null
    })
  }
  function handleReset() {
    setQuery('')
    setFilterColumn('all')
    router.push(pathname)
  }
  function handleExportCSV() {
    const params = new URLSearchParams(window.location.search)
    window.open(`/api/customers/export?${params.toString()}`, '_blank')
  }

  const currentCallStatus = searchParams.get('callStatus') ?? ''
  const currentAvailDate = searchParams.get('consultAvailDate') ?? ''
  const currentAvailTime = searchParams.get('consultAvailTime') ?? ''

  return (
    <div className="glass-card mb-4 px-4 py-3 rounded-xl border overflow-x-hidden min-w-0" style={{ borderColor: 'var(--aurora-border)', fontSize: '16px' }}>
      {/* 1행: 검색 + 버튼 + 건수 */}
      <div className="flex flex-wrap gap-2 items-center mb-2">
        <select
          value={filterColumn}
          onChange={(e) => setFilterColumn(e.target.value)}
          className="cursor-pointer rounded-lg px-2 py-1 focus:outline-none focus:ring-2 transition-all hover:brightness-110 shrink-0"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', width: '110px' }}
        >
          {FILTER_COLUMNS.map(col => (
            <option key={col.value} value={col.value}>{col.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="검색어..."
          className="cursor-text rounded-lg px-2 py-1 focus:outline-none focus:ring-2 flex-1 min-w-[120px] transition-all"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)' }}
        />
        <button onClick={handleSearch} className="cursor-pointer px-3 py-1 rounded-lg font-bold transition-all hover:scale-105 shrink-0" style={{ background: 'linear-gradient(135deg, var(--aurora-primary), var(--aurora-primary-dark))', color: '#fff' }}>
          🔍
        </button>
        <button onClick={handleReset} className="cursor-pointer px-3 py-1 rounded-lg transition-all hover:scale-105 shrink-0" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)', border: '1px solid var(--aurora-border)' }}>
          ↺
        </button>
        <button onClick={handleExportCSV} className="cursor-pointer px-3 py-1 rounded-lg font-bold transition-all hover:scale-105 shrink-0" style={{ background: 'linear-gradient(135deg, var(--aurora-emerald), #059669)', color: '#fff' }}>
          CSV↓
        </button>
        {/* 인원수 */}
        <span className="shrink-0 ml-2 flex items-baseline gap-1">
          <span className="text-2xl font-black tabular-nums" style={{ color: 'var(--aurora-primary-light)', letterSpacing: '-0.03em' }}>{total}</span>
          <span className="font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>명</span>
        </span>
      </div>

      {/* 2행: 통화상태 + 일정필터 — code_0318 btn-group-sm 기준 14px */}
      <div className="flex flex-wrap items-center gap-1.5" style={{ fontSize: '14px' }}>
        <span className="font-bold shrink-0" style={{ color: 'var(--aurora-text-muted)' }}>통화:</span>
        <button
          onClick={() => updateParams({ callStatus: null })}
          className="cursor-pointer px-2.5 py-1 rounded-full font-semibold transition-all hover:-translate-y-0.5"
          style={!currentCallStatus
            ? { background: 'var(--aurora-primary-light)', color: '#fff' }
            : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
        >
          전체
        </button>
        {CALL_STATUSES.map((cs) => (
          <button
            key={cs}
            onClick={() => updateParams({ callStatus: cs })}
            className="cursor-pointer px-2.5 py-1 rounded-full font-semibold transition-all hover:-translate-y-0.5 whitespace-nowrap"
            style={currentCallStatus === cs
              ? { background: 'var(--aurora-primary-light)', color: '#fff' }
              : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
          >
            {cs.replace('(3분 이상)', '')}
          </button>
        ))}
        <button
          onClick={() => updateParams({ callStatus: '__none__' })}
          className="cursor-pointer px-2.5 py-1 rounded-full font-semibold transition-all hover:-translate-y-0.5"
          style={currentCallStatus === '__none__'
            ? { background: 'var(--aurora-primary-light)', color: '#fff' }
            : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
        >
          미통화
        </button>

        <span className="font-bold shrink-0 ml-2" style={{ color: 'var(--aurora-text-muted)' }}>일정:</span>
        {[{ label: '전체', value: '' }, { label: '평일', value: '평일' }, { label: '주말', value: '주말' }].map((opt) => (
          <button key={opt.value} onClick={() => updateParams({ consultAvailDate: opt.value || null })}
            className="cursor-pointer px-2.5 py-1 font-bold rounded-lg transition-all"
            style={currentAvailDate === opt.value
              ? { background: 'var(--aurora-primary)', color: '#fff' }
              : { color: 'var(--aurora-text-muted)', background: 'var(--aurora-surface-4)', border: '1px solid var(--aurora-border)' }}
          >{opt.label}</button>
        ))}
        {[
          { label: '전체', value: '' }, { label: '10~12시', value: '오전 10' },
          { label: '12~3시', value: '오전 12' }, { label: '3~7시', value: '오후 3' }, { label: '기타', value: '기타' },
        ].map((opt) => (
          <button key={opt.value} onClick={() => updateParams({ consultAvailTime: opt.value || null })}
            className="cursor-pointer px-2.5 py-1 font-bold rounded-lg transition-all"
            style={currentAvailTime === opt.value
              ? { background: 'var(--aurora-emerald)', color: '#fff' }
              : { color: 'var(--aurora-text-muted)', background: 'var(--aurora-surface-4)', border: '1px solid var(--aurora-border)' }}
          >{opt.label}</button>
        ))}
      </div>
    </div>
  )
}
