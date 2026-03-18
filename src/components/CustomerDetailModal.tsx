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
      const [custRes, logsRes] = await Promise.all([
        fetch(`/api/customers/${id}`),
        fetch(`/api/customers/${id}/logs`),
      ])
      if (!custRes.ok) throw new Error('Customer not found')
      const custData = await custRes.json()
      const logsData = logsRes.ok ? await logsRes.json() : []

      const consultantName = custData.assignments?.[0]?.consultant?.name ?? '-'
      setCustomer({ ...custData, _consultantName: consultantName })
      setLogs(Array.isArray(logsData) ? logsData : logsData.logs ?? [])
    } catch {
      setError('Failed to load customer data')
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
      aria-label="Customer Detail"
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
          aria-label="Resize panel"
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize transition-colors z-10"
          style={{ background: 'transparent' }}
          onMouseDown={handleMouseDown}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(129,140,248,0.3)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        />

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
            style={{ color: 'var(--aurora-text-muted)' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-text)'; e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)'; e.currentTarget.style.background = 'transparent' }}
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading && (
            <div className="flex items-center justify-center py-16" style={{ color: 'var(--aurora-text-muted)' }}>
              <svg className="animate-spin h-6 w-6 mr-2" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading…
            </div>
          )}
          {error && (
            <div className="text-center py-16 text-sm" style={{ color: 'var(--aurora-rose)' }}>{error}</div>
          )}
          {customer && !loading && (
            <CustomerDetailTabs
              customer={customer}
              customerId={customerId}
              isAdmin={isAdmin}
              logs={logs}
              t={t}
              onLogAdded={() => fetchCustomer(customerId)}
            />
          )}
        </div>
      </div>
    </div>
  )
}
