'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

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

  const conversionRate = statTotal > 0 ? Math.round((statSeminarPaid / statTotal) * 100) : 0

  // GAS CRM 색상 팔레트 (Bootstrap 5.3)
  const cards = [
    {
      label: '총 고객 (필터초기화)',
      value: statTotal.toLocaleString(),
      suffix: '명',
      borderColor: '#FFC107',
      textColor: '#FFD700',
      onClick: () => router.push('/dashboard/customers'),
      clickable: true,
    },
    {
      label: '세미나 결제',
      value: statSeminarPaid.toLocaleString(),
      suffix: '명',
      borderColor: '#198754',
      textColor: '#198754',
      onClick: () => router.push('/dashboard/customers?seminarPaid=true'),
      clickable: true,
    },
    {
      label: '결제 전환율',
      value: `${conversionRate}`,
      suffix: '%',
      borderColor: '#ffc107',
      textColor: '#ffc107',
      onClick: undefined,
      clickable: false,
    },
    {
      label: isAdmin ? '총 지급 인센티브 (클릭)' : '내 인센티브 (클릭)',
      value: showIncentive ? incentiveAmount.toLocaleString() : '****',
      suffix: showIncentive ? '원' : '',
      borderColor: '#0dcaf0',
      textColor: '#0dcaf0',
      onClick: () => setShowIncentive((v) => !v),
      clickable: true,
    },
    {
      label: '대기중 (미컨택)',
      value: statPending.toLocaleString(),
      suffix: '명',
      borderColor: '#6c757d',
      textColor: '#6c757d',
      onClick: () => router.push('/dashboard/customers?callStatus=__none__'),
      clickable: true,
    },
    {
      label: '재통화 / 부재',
      value: statRecallAbsent.toLocaleString(),
      suffix: '명',
      borderColor: '#0d6efd',
      textColor: '#0d6efd',
      onClick: () => router.push('/dashboard/customers?callStatusGroup=recall_absent'),
      clickable: true,
    },
    {
      label: '상담중 (성공)',
      value: statSuccess.toLocaleString(),
      suffix: '명',
      borderColor: '#20c997',
      textColor: '#198754',
      onClick: () => router.push('/dashboard/customers?callStatus=%EC%84%B1%EA%B3%B5(3%EB%B6%84+%EC%9D%B4%EC%83%81)'),
      clickable: true,
    },
    {
      label: '거절 / 결번',
      value: statRejectDca.toLocaleString(),
      suffix: '명',
      borderColor: '#dc3545',
      textColor: '#dc3545',
      onClick: () => router.push('/dashboard/customers?callStatusGroup=reject_dca'),
      clickable: true,
    },
  ]

  return (
    <>
      {/* 첫째 줄: 4개 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {cards.slice(0, 4).map((card) => (
          <div
            key={card.label}
            onClick={card.onClick}
            className="glass-card stat-card relative overflow-hidden transition-all duration-300"
            style={{
              borderLeft: `5px solid ${card.borderColor}`,
              borderRadius: '12px',
              padding: '1.25rem',
              cursor: 'pointer',
              background: `linear-gradient(135deg, ${card.borderColor}20, rgba(255,255,255,0.05))`,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)'
              e.currentTarget.style.boxShadow = `0 8px 16px rgba(0,0,0,0.3), 0 0 15px ${card.borderColor}60`
              e.currentTarget.style.background = `linear-gradient(135deg, ${card.borderColor}30, rgba(255,255,255,0.1))`
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
              e.currentTarget.style.background = `linear-gradient(135deg, ${card.borderColor}20, rgba(255,255,255,0.05))`
            }}
          >
            <p className="font-bold mb-2 transition-colors" style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}>
              {card.label}
            </p>
            <p className="font-bold flex items-baseline drop-shadow-md" style={{ fontSize: '1.75rem', color: card.textColor }}>
              {card.value}
              <span className="ml-1 font-normal" style={{ fontSize: '0.9rem', color: 'var(--aurora-text-muted)' }}>
                {card.suffix}
              </span>
            </p>
          </div>
        ))}
      </div>

      {/* 둘째 줄: 4개 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.slice(4, 8).map((card) => (
          <div
            key={card.label}
            onClick={card.onClick}
            className="glass-card stat-card relative overflow-hidden transition-all duration-300"
            style={{
              borderLeft: `5px solid ${card.borderColor}`,
              borderRadius: '12px',
              padding: '1.25rem',
              cursor: 'pointer',
              background: `linear-gradient(135deg, ${card.borderColor}20, rgba(255,255,255,0.05))`,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-3px)'
              e.currentTarget.style.boxShadow = `0 8px 16px rgba(0,0,0,0.3), 0 0 15px ${card.borderColor}60`
              e.currentTarget.style.background = `linear-gradient(135deg, ${card.borderColor}30, rgba(255,255,255,0.1))`
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
              e.currentTarget.style.background = `linear-gradient(135deg, ${card.borderColor}20, rgba(255,255,255,0.05))`
            }}
          >
            <p className="font-bold mb-2 transition-colors" style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}>
              {card.label}
            </p>
            <p className="font-bold flex items-baseline drop-shadow-md" style={{ fontSize: '1.75rem', color: card.textColor }}>
              {card.value}
              <span className="ml-1 font-normal" style={{ fontSize: '0.9rem', color: 'var(--aurora-text-muted)' }}>
                {card.suffix}
              </span>
            </p>
          </div>
        ))}
      </div>
    </>
  )
}
