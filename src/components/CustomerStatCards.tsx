'use client'

import { useState, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

type Props = {
  statTotal: number
  statSeminarPaid: number
  statPending: number
  statRecallAbsent: number
  statSuccess: number
  statRejectDca: number
  incentiveAmount: number
  isAdmin: boolean
}

// 개별 카드 컴포넌트 - 키보드 접근성 포함
function StatCardButton({
  label,
  value,
  suffix,
  borderColor,
  textColor,
  onClick,
  clickable = true
}: {
  label: string
  value: string
  suffix: string
  borderColor: string
  textColor: string
  onClick?: () => void
  clickable?: boolean
}) {
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  // prefers-reduced-motion 체크
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const isInteractive = isHovered || isFocused

  const cardStyle = useMemo(() => ({
    borderLeft: `5px solid ${borderColor}`,
    borderRadius: '12px',
    padding: '1.25rem',
    cursor: clickable ? 'pointer' : 'default',
    background: isInteractive
      ? `linear-gradient(135deg, ${borderColor}30, rgba(255,255,255,0.1))`
      : `linear-gradient(135deg, ${borderColor}20, rgba(255,255,255,0.05))`,
    borderTop: '1px solid rgba(255,255,255,0.08)',
    borderRight: '1px solid rgba(255,255,255,0.08)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    transform: (!prefersReducedMotion && isInteractive) ? 'translateY(-3px)' : 'translateY(0)',
    boxShadow: isInteractive ? `0 8px 16px rgba(0,0,0,0.3), 0 0 15px ${borderColor}60` : 'none',
    transition: prefersReducedMotion ? 'none' : 'all 0.3s ease',
  }), [borderColor, clickable, isInteractive, prefersReducedMotion])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && clickable && onClick) {
      e.preventDefault()
      onClick()
    }
  }, [clickable, onClick])

  const content = (
    <>
      <p className="font-bold mb-2 transition-colors pointer-events-none"
         style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}>
        {label}
      </p>
      <p className="font-bold flex items-baseline drop-shadow-md pointer-events-none"
         style={{ fontSize: '1.75rem', color: textColor }}>
        {value}
        <span className="ml-1 font-normal"
              style={{ fontSize: '0.9rem', color: 'var(--aurora-text-muted)' }}>
          {suffix}
        </span>
      </p>
    </>
  )

  if (!clickable || !onClick) {
    return (
      <div className="glass-card stat-card relative overflow-hidden" style={cardStyle}>
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      className="glass-card stat-card relative overflow-hidden text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        ...cardStyle,
        '--tw-ring-color': borderColor,
        '--tw-ring-offset-color': 'var(--aurora-surface-1)',
      } as any}
      aria-label={`${label}: ${value}${suffix}`}
    >
      {content}
    </button>
  )
}

export default function CustomerStatCards({
  statTotal,
  statSeminarPaid,
  statPending,
  statRecallAbsent,
  statSuccess,
  statRejectDca,
  incentiveAmount,
  isAdmin,
}: Props) {
  const router = useRouter()
  const [showIncentive, setShowIncentive] = useState(false)
  const t = useTranslations('customers')

  const conversionRate = statTotal > 0 ? Math.round((statSeminarPaid / statTotal) * 100) : 0

  // onClick 함수들을 메모이제이션하여 불필요한 리렌더링 방지
  const handleTotalClick = useCallback(() => router.push('/dashboard/customers'), [router])
  const handleSeminarPaidClick = useCallback(() => router.push('/dashboard/customers?seminarPaid=true'), [router])
  const handleIncentiveToggle = useCallback(() => setShowIncentive(prev => !prev), [])
  const handleWaitingClick = useCallback(() => router.push('/dashboard/customers?callStatus=__none__'), [router])
  const handleRecallAbsentClick = useCallback(() => router.push('/dashboard/customers?callStatusGroup=recall_absent'), [router])
  const handleSuccessClick = useCallback(() => router.push('/dashboard/customers?callStatus=%EC%84%B1%EA%B3%B5(3%EB%B6%84+%EC%9D%B4%EC%83%81)'), [router])
  const handleRejectDcaClick = useCallback(() => router.push('/dashboard/customers?callStatusGroup=reject_dca'), [router])

  // GAS CRM 색상 팔레트 (Bootstrap 5.3)
  const cards = useMemo(() => [
    {
      label: t('stats.totalCustomers'),
      value: statTotal.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#FFC107',
      textColor: '#FFD700',
      onClick: handleTotalClick,
      clickable: true,
    },
    {
      label: t('stats.seminarPaid'),
      value: statSeminarPaid.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#198754',
      textColor: '#198754',
      onClick: handleSeminarPaidClick,
      clickable: true,
    },
    {
      label: t('stats.conversionRate'),
      value: `${conversionRate}`,
      suffix: t('stats.percentUnit'),
      borderColor: '#ffc107',
      textColor: '#ffc107',
      onClick: undefined,
      clickable: false,
    },
    {
      label: isAdmin ? t('stats.totalIncentive') : t('stats.myIncentive'),
      value: showIncentive ? incentiveAmount.toLocaleString() : '****',
      suffix: showIncentive ? t('stats.currencyUnit') : '',
      borderColor: '#0dcaf0',
      textColor: '#0dcaf0',
      onClick: handleIncentiveToggle,
      clickable: true,
    },
    {
      label: t('stats.waitingUncontacted'),
      value: statPending.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#6c757d',
      textColor: '#6c757d',
      onClick: handleWaitingClick,
      clickable: true,
    },
    {
      label: t('stats.recallAbsent'),
      value: statRecallAbsent.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#0d6efd',
      textColor: '#0d6efd',
      onClick: handleRecallAbsentClick,
      clickable: true,
    },
    {
      label: t('stats.consultingSuccess'),
      value: statSuccess.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#20c997',
      textColor: '#198754',
      onClick: handleSuccessClick,
      clickable: true,
    },
    {
      label: t('stats.rejectDisconnected'),
      value: statRejectDca.toLocaleString(),
      suffix: t('stats.personUnit'),
      borderColor: '#dc3545',
      textColor: '#dc3545',
      onClick: handleRejectDcaClick,
      clickable: true,
    },
  ], [
    t, statTotal, statSeminarPaid, conversionRate, isAdmin, showIncentive,
    incentiveAmount, statPending, statRecallAbsent, statSuccess, statRejectDca,
    handleTotalClick, handleSeminarPaidClick, handleIncentiveToggle, handleWaitingClick,
    handleRecallAbsentClick, handleSuccessClick, handleRejectDcaClick
  ])

  return (
    <>
      {/* 첫째 줄: 4개 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {cards.slice(0, 4).map((card) => (
          <StatCardButton key={card.label} {...card} />
        ))}
      </div>

      {/* 둘째 줄: 4개 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.slice(4, 8).map((card) => (
          <StatCardButton key={card.label} {...card} />
        ))}
      </div>
    </>
  )
}
