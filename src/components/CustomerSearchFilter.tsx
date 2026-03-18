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
    <div className="glass-card mb-6 p-5 rounded-xl border" style={{ borderColor: 'var(--aurora-border)' }}>
      {/* Search bar with dropdown */}
      <div className="flex flex-col lg:flex-row gap-3 items-center mb-5">
        <span className="font-bold text-sm whitespace-nowrap" style={{ color: 'var(--aurora-text)' }}>
          🔍 검색 필터:
        </span>
        <select
          value={filterColumn}
          onChange={(e) => setFilterColumn(e.target.value)}
          className="cursor-pointer rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 w-full lg:w-36 transition-all hover:brightness-110"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)' }}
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
          placeholder="검색어를 입력하세요..."
          className="cursor-text rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 w-full transition-all hover:brightness-110"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)' }}
        />
        <div className="flex gap-2 w-full lg:w-auto">
          <button
            onClick={handleSearch}
            className="cursor-pointer flex-1 lg:flex-none px-4 py-2 rounded-lg font-bold text-xs transition-all hover:scale-105 hover:brightness-110 whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, var(--aurora-primary), var(--aurora-primary-dark))', color: '#fff', boxShadow: '0 4px 12px rgba(99,102,241,0.2)' }}
          >
            {t.search ?? '검색'}
          </button>
          <button
            onClick={handleReset}
            className="cursor-pointer flex-1 lg:flex-none px-4 py-2 rounded-lg font-medium text-xs transition-all hover:scale-105 hover:brightness-110 whitespace-nowrap"
            style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)', border: '1px solid var(--aurora-border)' }}
          >
            {t.reset ?? '초기화'}
          </button>
          <button
            onClick={handleExportCSV}
            className="cursor-pointer flex-1 lg:flex-none px-4 py-2 rounded-lg font-bold text-xs transition-all hover:scale-105 hover:brightness-110 whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, var(--aurora-emerald), #059669)', color: '#fff', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}
          >
            {t.csvExport ?? 'CSV ↓'}
          </button>
        </div>
        <span className="text-sm font-medium ml-3 whitespace-nowrap" style={{ color: 'var(--aurora-text)' }}>
          총 {total}명 조회
        </span>
      </div>

      {/* Call status filter */}
      <div className="flex flex-wrap items-center gap-2 pb-5 mb-5" style={{ borderBottom: '1px solid var(--aurora-border-strong)' }}>
        <span className="font-bold text-sm mr-2" style={{ color: 'var(--aurora-text-secondary)' }}>
          {t.callStatusLabel ?? '통화상태:'}
        </span>
        <button
          onClick={() => updateParams({ callStatus: null })}
          className="cursor-pointer px-4 py-1.5 rounded-full text-xs font-semibold transition-all hover:-translate-y-0.5 hover:brightness-110"
          style={!currentCallStatus
            ? { background: 'var(--aurora-primary-light)', color: '#fff', boxShadow: '0 4px 10px rgba(99,102,241,0.3)' }
            : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
        >
          {t.all ?? '전체'}
        </button>
        {CALL_STATUSES.map((cs) => (
          <button
            key={cs}
            onClick={() => updateParams({ callStatus: cs })}
            className="cursor-pointer px-4 py-1.5 rounded-full text-xs font-semibold transition-all hover:-translate-y-0.5 hover:brightness-110"
            style={currentCallStatus === cs
              ? { background: 'var(--aurora-primary-light)', color: '#fff', boxShadow: '0 4px 10px rgba(99,102,241,0.3)' }
              : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
          >
            {cs}
          </button>
        ))}
        <button
          onClick={() => updateParams({ callStatus: '__none__' })}
          className="cursor-pointer px-4 py-1.5 rounded-full text-xs font-semibold transition-all hover:-translate-y-0.5 hover:brightness-110"
          style={currentCallStatus === '__none__'
            ? { background: 'var(--aurora-primary-light)', color: '#fff', boxShadow: '0 4px 10px rgba(99,102,241,0.3)' }
            : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}
        >
          {t.noCall ?? '미통화'}
        </button>
      </div>

      {/* Date/time filters */}
      <div className="flex flex-wrap gap-8 items-center">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm" style={{ color: 'var(--aurora-text-secondary)' }}>
            ⚡ 상담 일정 분류:
          </span>
          <div className="flex bg-opacity-40 p-1 rounded-xl" style={{ background: 'var(--aurora-surface-3)' }}>
            {[
              { label: t.all ?? '전체', value: '' },
              { label: t.weekday ?? '평일', value: '평일' },
              { label: t.weekend ?? '주말', value: '주말' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => updateParams({ consultAvailDate: opt.value || null })}
                className="cursor-pointer px-4 py-1.5 text-xs font-bold rounded-lg transition-all hover:-translate-y-0.5 hover:brightness-110"
                style={currentAvailDate === opt.value
                  ? { background: 'var(--aurora-primary)', color: '#fff', boxShadow: '0 2px 8px rgba(99,102,241,0.4)' }
                  : { color: 'var(--aurora-text-muted)', background: 'transparent' }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-opacity-40 p-1 rounded-xl" style={{ background: 'var(--aurora-surface-3)' }}>
            {[
              { label: t.timeAll ?? '시간 전체', value: '' },
              { label: t.timeMorning1 ?? '오전 10~12시', value: '오전 10' },
              { label: t.timeMorning2 ?? '오전 12~3시', value: '오전 12' },
              { label: t.timeAfternoon ?? '오후 3~7시', value: '오후 3' },
              { label: t.timeOther ?? '기타 시간', value: '기타' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => updateParams({ consultAvailTime: opt.value || null })}
                className="cursor-pointer px-4 py-1.5 text-xs font-bold rounded-lg transition-all hover:-translate-y-0.5 hover:brightness-110"
                style={currentAvailTime === opt.value
                  ? { background: 'var(--aurora-emerald)', color: '#fff', boxShadow: '0 2px 8px rgba(16,185,129,0.4)' }
                  : { color: 'var(--aurora-text-muted)', background: 'transparent' }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
