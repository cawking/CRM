'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import CustomerDetailTabs from '@/components/CustomerDetailTabs'

type Props = {
  customerId: string | null
  isAdmin: boolean
  detailTranslations: Record<string, string>
  onClose: () => void
}

export default function CustomerDetailModal({ customerId, isAdmin, detailTranslations: t, onClose }: Props) {
  const [customer, setCustomer] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // 드래그 상태
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const dragging = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const posRef = useRef({ x: 0, y: 0 })

  // 모달 열릴 때 위치 초기화
  useEffect(() => {
    if (customerId) {
      setPos({ x: 0, y: 0 })
      posRef.current = { x: 0, y: 0 }
    }
  }, [customerId])

  const fetchCustomer = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/customers/${id}`)
      if (!res.ok) throw new Error(`${res.status}`)
      const custData = await res.json()
      const consultantName = custData.assignments?.[0]?.consultant?.name ?? '-'
      setCustomer({ ...custData, _consultantName: consultantName })
    } catch (err: any) {
      if (err.message?.includes('404')) setError('고객 정보를 찾을 수 없습니다.')
      else if (err.message?.includes('403')) setError('권한이 없습니다.')
      else if (err.message?.includes('500')) setError('서버 오류입니다.')
      else if (err.name === 'AbortError') return
      else setError(err.message || '알 수 없는 오류')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (customerId) fetchCustomer(customerId)
    else setCustomer(null)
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

  // 드래그 핸들러
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragging.current = true
    dragStart.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y }

    function handleMouseMove(ev: MouseEvent) {
      if (!dragging.current) return
      const newX = ev.clientX - dragStart.current.x
      const newY = ev.clientY - dragStart.current.y
      posRef.current = { x: newX, y: newY }
      setPos({ x: newX, y: newY })
    }

    function handleMouseUp() {
      dragging.current = false
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [])

  if (!customerId) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', overscrollBehavior: 'contain' } as any}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-label="고객 상세 정보"
    >
      <div
        ref={dialogRef}
        className="relative flex flex-col rounded-xl overflow-hidden"
        style={{
          width: '95vw',
          height: '92vh',
          maxWidth: '1600px',
          background: 'var(--aurora-surface-1)',
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
          border: '1px solid var(--aurora-border)',
          transform: `translate(${pos.x}px, ${pos.y}px)`,
        }}
      >
        {/* 헤더 - 드래그 가능 영역 */}
        <div
          className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{
            borderBottom: '1px solid var(--aurora-border)',
            cursor: 'move',
            userSelect: 'none',
          }}
          onMouseDown={handleDragStart}
        >
          <div className="flex items-center gap-3">
            <h2 className="font-bold" style={{ color: 'var(--aurora-text)', fontSize: '17px' }}>
              {customer?.name ?? '...'}
            </h2>
            {customer?.status && (
              <span className="px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}>
                {customer.status}
              </span>
            )}
            {customer?._consultantName && customer._consultantName !== '-' && (
              <span className="px-2 py-0.5 rounded-full font-medium"
                style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--aurora-primary-light)' }}>
                담당: {customer._consultantName}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            onMouseDown={(e) => e.stopPropagation()}
            className="p-1.5 rounded-lg transition-colors focus:outline-none focus-visible:ring-2"
            style={{ color: 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-text)'; e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)'; e.currentTarget.style.background = 'transparent' }}
            aria-label="닫기"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-hidden">
          {loading && (
            <div className="flex items-center justify-center h-full" style={{ color: 'var(--aurora-text-muted)' }} role="status">
              <svg className="animate-spin h-8 w-8 mr-3" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <span className="font-medium">데이터를 불러오는 중...</span>
            </div>
          )}
          {error && (
            <div role="alert" className="flex flex-col items-center justify-center h-full p-8 text-center">
              <p className="font-bold mb-4" style={{ color: 'var(--aurora-rose)' }}>{error}</p>
              <button
                onClick={() => customerId && fetchCustomer(customerId)}
                className="px-4 py-2 rounded-xl transition hover:scale-105"
                style={{ background: 'var(--aurora-surface-3)', color: 'var(--aurora-text-secondary)', border: '1px solid var(--aurora-border)' }}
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
              t={t}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </div>
  )
}
