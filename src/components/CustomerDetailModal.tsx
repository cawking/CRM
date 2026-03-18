'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import CustomerDetailTabs from '@/components/CustomerDetailTabs'
import { fetchParallel, invalidateCache } from '@/lib/fetcher'

type Props = {
  customerId: string | null
  isAdmin: boolean
  detailTranslations: Record<string, string>
  onClose: () => void
}

export default function CustomerDetailModal({ customerId, isAdmin, detailTranslations: t, onClose }: Props) {
  const [customer, setCustomer] = useState<any>(null)
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [width, setWidth] = useState(720)
  const dialogRef = useRef<HTMLDivElement>(null)
  const resizing = useRef(false)
  const startX = useRef(0)
  const startW = useRef(0)

  const MIN_WIDTH = 480
  const MAX_WIDTH = 1200

  const fetchCustomer = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)

    try {
      // Vercel Best Practice: async-parallel - 병렬 요청
      const [custData, logsData] = await fetchParallel<[any, any]>([
        { url: `/api/customers/${id}`, options: { cache: true } },
        { url: `/api/customers/${id}/logs`, options: { cache: true } },
      ])

      const consultantName = custData.assignments?.[0]?.consultant?.name ?? '-'
      setCustomer({ ...custData, _consultantName: consultantName })
      setLogs(Array.isArray(logsData) ? logsData : logsData.logs ?? [])
    } catch (err: any) {
      // 구체적인 에러 메시지 처리
      if (err.message?.includes('404')) {
        setError('고객 정보를 찾을 수 없습니다.')
      } else if (err.message?.includes('403')) {
        setError('이 고객 정보를 볼 수 있는 권한이 없습니다.')
      } else if (err.message?.includes('500')) {
        setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
      } else if (err.name === 'AbortError') {
        // 요청이 취소된 경우 무시
        return
      } else if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setError('네트워크 연결을 확인해주세요.')
      } else {
        setError(err.message || '알 수 없는 오류가 발생했습니다.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (customerId) {
      fetchCustomer(customerId)
    } else {
      setCustomer(null)
      setLogs([])
    }
  }, [customerId, fetchCustomer])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    if (customerId) {
      document.addEventListener('keydown', handleKey)
      return () => document.removeEventListener('keydown', handleKey)
    }
  }, [customerId, onClose])

  const widthRef = useRef(width)
  widthRef.current = width

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    resizing.current = true
    startX.current = e.clientX
    startW.current = widthRef.current

    function handleMouseMove(ev: MouseEvent) {
      if (!resizing.current) return
      const delta = startX.current - ev.clientX
      const newW = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startW.current + delta))
      setWidth(newW)
    }

    function handleMouseUp() {
      resizing.current = false
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [])

  if (!customerId) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-label="고객 상세 정보"
      aria-describedby="customer-detail-desc"
    >
      <div
        ref={dialogRef}
        className="relative h-full flex flex-col animate-slide-in-right"
        style={{
          width: `${width}px`,
          background: 'var(--aurora-surface-1)',
          boxShadow: '-8px 0 32px rgba(0,0,0,0.4)',
        }}
      >
        {/* 리사이즈 핸들 */}
        <div
          role="separator"
          aria-label="패널 크기 조절"
          aria-orientation="vertical"
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize transition-colors z-10"
          style={{ background: 'transparent' }}
          onMouseDown={handleMouseDown}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(129,140,248,0.3)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        />

        <div id="customer-detail-desc" className="sr-only">
          고객의 상세 정보, 상담 이력, 준비사항 등을 확인하고 수정할 수 있습니다.
        </div>

        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{ borderBottom: '1px solid var(--aurora-border)' }}>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold" style={{ color: 'var(--aurora-text)' }}>
              {customer?.name ?? '...'}
            </h2>
            {customer?.status && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}>
                {customer.status}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg transition-colors focus:outline-none focus:ring-2"
            style={{ color: 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-text)'; e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)'; e.currentTarget.style.background = 'transparent' }}
            aria-label={t?.close ?? '닫기'}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading && (
            <div className="flex items-center justify-center py-16" style={{ color: 'var(--aurora-text-muted)' }} role="status" aria-live="polite">
              <svg className="animate-spin h-6 w-6 mr-2" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span>데이터를 불러오는 중...</span>
            </div>
          )}
          {error && (
            <div role="alert" aria-live="assertive" className="text-center py-16">
              <p className="text-sm mb-2" style={{ color: 'var(--aurora-rose)' }}>{error}</p>
              <button
                onClick={() => customerId && fetchCustomer(customerId)}
                className="text-xs px-3 py-1.5 rounded-lg transition-colors"
                style={{
                  background: 'var(--aurora-surface-3)',
                  color: 'var(--aurora-text-secondary)',
                  border: '1px solid var(--aurora-border)'
                }}
                aria-label="다시 시도"
              >
                다시 시도
              </button>
            </div>
          )}
          {customer && !loading && (
            <CustomerDetailTabs
              customer={customer}
              customerId={customerId}
              isAdmin={isAdmin}
              logs={logs}
              t={t}
              onLogAdded={() => {
                // 캐시 무효화 후 다시 로드
                invalidateCache(`/api/customers/${customerId}`)
                fetchCustomer(customerId)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
