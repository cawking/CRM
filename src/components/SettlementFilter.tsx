'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

type Consultant = { id: string; name: string }

export default function SettlementFilter({
  consultants,
  currentStatus,
  currentSettleMonth,
  currentConsultantId,
}: {
  consultants: Consultant[]
  currentStatus?: string
  currentSettleMonth?: string
  currentConsultantId?: string
}) {
  const router = useRouter()
  const t = useTranslations('settlements')
  const [status, setStatus] = useState(currentStatus ?? '')
  const [settleMonth, setSettleMonth] = useState(currentSettleMonth ?? '')
  const [consultantId, setConsultantId] = useState(currentConsultantId ?? '')
  const [consultantQuery, setConsultantQuery] = useState(
    consultants.find((c) => c.id === currentConsultantId)?.name ?? ''
  )
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const filtered = consultantQuery.trim()
    ? consultants.filter((c) =>
        c.name.toLowerCase().includes(consultantQuery.toLowerCase())
      )
    : consultants

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleSubmit() {
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (settleMonth) params.set('settleMonth', settleMonth)
    if (consultantId) params.set('consultantId', consultantId)
    router.push(`/dashboard/settlements?${params.toString()}`)
  }

  function selectConsultant(c: Consultant | null) {
    const newId = c?.id ?? ''
    const newName = c?.name ?? ''
    setConsultantId(newId)
    setConsultantQuery(newName)
    setShowDropdown(false)

    // 선택 즉시 필터 적용
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (settleMonth) params.set('settleMonth', settleMonth)
    if (newId) params.set('consultantId', newId)
    router.push(`/dashboard/settlements?${params.toString()}`)
  }

  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any

  return (
    <form className="glass-card p-4 mb-4 flex flex-wrap gap-3 items-end relative z-30" onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
      <div>
        <label htmlFor="sf-status" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('filterStatus')}</label>
        <select
          id="sf-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="text-[15px] rounded-lg px-3 py-1.5 focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        >
          <option value="">{t('filterAll')}</option>
          <option value="PENDING">{t('statusPending')}</option>
          <option value="CONFIRMED">{t('statusConfirmed')}</option>
          <option value="PAID">{t('statusPaid')}</option>
          <option value="CANCELLED">{t('statusCancelled')}</option>
        </select>
      </div>
      <div>
        <label htmlFor="sf-month" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('filterSettleMonth')}</label>
        <input
          id="sf-month"
          type="month"
          value={settleMonth}
          onChange={(e) => setSettleMonth(e.target.value)}
          className="text-[15px] rounded-lg px-3 py-1.5 focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        />
      </div>
      <div className="relative" ref={dropdownRef}>
        <label htmlFor="sf-consultant" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('filterConsultant')}</label>
        <div className="relative">
          <input
            id="sf-consultant"
            type="text"
            value={consultantQuery}
            onChange={(e) => {
              setConsultantQuery(e.target.value)
              setConsultantId('')
              setShowDropdown(true)
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder={t('filterConsultantSearch')}
            className="text-[15px] rounded-lg px-3 py-1.5 w-40 pr-7 focus:outline-none focus-visible:ring-2"
            style={inputStyle}
          />
          {consultantQuery && (
            <button
              type="button"
              onClick={() => { setConsultantQuery(''); setConsultantId('') }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[13px] w-5 h-5 rounded-full flex items-center justify-center transition-colors"
              style={{ color: 'var(--aurora-text-muted)', background: 'var(--aurora-surface-4)' }}
              aria-label="조교 필터 지우기"
            >✕</button>
          )}
        </div>
        {showDropdown && (
          <div className="absolute z-50 top-full left-0 mt-1 w-56 rounded-lg max-h-48 overflow-y-auto"
            style={{ background: 'var(--aurora-surface-2)', border: '1px solid var(--aurora-border-strong)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
            <button
              type="button"
              onClick={() => selectConsultant(null)}
              className="w-full text-left px-3 py-2 text-[15px] transition-colors"
              style={{ color: 'var(--aurora-text-muted)' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
            >
              {t('filterAll')}
            </button>
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>—</div>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectConsultant(c)}
                  className="w-full text-left px-3 py-2 text-[15px] transition-colors"
                  style={{
                    color: consultantId === c.id ? 'var(--aurora-primary-light)' : 'var(--aurora-text)',
                    background: consultantId === c.id ? 'rgba(129,140,248,0.1)' : 'transparent',
                    fontWeight: consultantId === c.id ? 500 : 400,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = consultantId === c.id ? 'rgba(129,140,248,0.1)' : 'transparent' }}
                >
                  {c.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>
      <button
        type="submit"
        className="text-[15px] px-4 py-1.5 rounded-lg font-medium transition"
        style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
      >
        {t('filterSearch')}
      </button>
      {(status || settleMonth || consultantId) && (
        <button
          type="button"
          onClick={() => {
            setStatus('')
            setSettleMonth('')
            setConsultantId('')
            setConsultantQuery('')
            router.push('/dashboard/settlements')
          }}
          className="text-[15px] px-3 py-1.5 rounded-lg font-medium transition-colors"
          style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}
        >
          초기화
        </button>
      )}
    </form>
  )
}
