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

  // rerender-defer-reads: read searchParams inside callback to keep it stable
  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(window.location.search)
      for (const [key, value] of Object.entries(updates)) {
        if (value == null || value === '') {
          params.delete(key)
        } else {
          params.set(key, value)
        }
      }
      params.delete('page')
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname]
  )

  function handleSearch() {
    updateParams({ q: query || null })
  }

  function handleReset() {
    setQuery('')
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
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      {/* 검색 바 */}
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          name="q"
          aria-label={t.searchPlaceholder ?? '고객 검색'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder={t.searchPlaceholder ?? '이름, 연락처, 메모 등 검색…'}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleSearch}
          className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          {t.search ?? '검색'}
        </button>
        <button
          onClick={handleReset}
          className="border border-gray-300 text-gray-600 text-sm px-3 py-2 rounded-lg hover:bg-gray-50"
        >
          {t.reset ?? '초기화'}
        </button>
        <button
          onClick={handleExportCSV}
          className="border border-green-300 text-green-700 text-sm px-3 py-2 rounded-lg hover:bg-green-50"
        >
          {t.csvExport ?? 'CSV ↓'}
        </button>
      </div>

      {/* 통화상태 필터 */}
      <div className="flex flex-wrap gap-1.5">
        <span className="text-xs text-gray-500 self-center mr-1">{t.callStatusLabel ?? '통화상태:'}</span>
        <button
          onClick={() => updateParams({ callStatus: null })}
          className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
            !currentCallStatus ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {t.all ?? '전체'}
        </button>
        {CALL_STATUSES.map((cs) => (
          <button
            key={cs}
            onClick={() => updateParams({ callStatus: cs })}
            className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
              currentCallStatus === cs ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {cs}
          </button>
        ))}
        <button
          onClick={() => updateParams({ callStatus: '__none__' })}
          className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
            currentCallStatus === '__none__' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {t.noCall ?? '미통화'}
        </button>
      </div>

      {/* 빠른 라디오 필터: 상담가능일정 + 상담가능시간 */}
      <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500 mr-1">{t.availDateLabel ?? '상담일정:'}</span>
          {[
            { label: t.all ?? '전체', value: '' },
            { label: t.weekday ?? '평일', value: '평일' },
            { label: t.weekend ?? '주말', value: '주말' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => updateParams({ consultAvailDate: opt.value || null })}
              className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                currentAvailDate === opt.value ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500 mr-1">{t.availTimeLabel ?? '시간대:'}</span>
          {[
            { label: t.all ?? '전체', value: '' },
            { label: t.morning ?? '오전', value: '오전' },
            { label: t.afternoon ?? '오후', value: '오후' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => updateParams({ consultAvailTime: opt.value || null })}
              className={`text-xs px-2.5 py-1 rounded-full transition-colors ${
                currentAvailTime === opt.value ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
