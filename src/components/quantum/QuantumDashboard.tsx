'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

// Quantum Dashboard - 미래적 데이터 시각화 대시보드
export default function QuantumDashboard({ stats, translations: t }: any) {
  const [mounted, setMounted] = useState(false)
  const [hoveredCard, setHoveredCard] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    // 페이지 로드 시 순차적 애니메이션
    const cards = document.querySelectorAll('.quantum-reveal')
    cards.forEach((card, index) => {
      setTimeout(() => {
        card.classList.add('revealed')
      }, index * 100)
    })
  }, [])

  if (!mounted) return null

  const {
    totalCustomers,
    pendingCount,
    activeCount,
    unassignedCount,
    todayLogs,
    conversionRate,
    seminarPaidCount,
    totalIncentive,
  } = stats

  const statCards = [
    {
      id: 'total',
      label: t('totalCustomers'),
      value: totalCustomers,
      color: 'cyan',
      icon: '◈',
      href: '/dashboard/customers',
      bgGradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    },
    {
      id: 'pending',
      label: t('pendingLabel'),
      value: pendingCount,
      color: 'amber',
      icon: '◉',
      href: '/dashboard/customers?status=PENDING',
      bgGradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    },
    {
      id: 'active',
      label: t('activeLabel'),
      value: activeCount,
      color: 'lime',
      icon: '◆',
      href: '/dashboard/customers?status=ACTIVE',
      bgGradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    },
    {
      id: 'unassigned',
      label: t('unassignedLabel'),
      value: unassignedCount,
      color: 'magenta',
      icon: '◎',
      href: '/dashboard/customers?status=UNASSIGNED',
      bgGradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      alert: unassignedCount > 0,
    },
    {
      id: 'logs',
      label: t('todayLogs'),
      value: todayLogs,
      color: 'violet',
      icon: '◇',
      bgGradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    },
  ]

  return (
    <div className="quantum-dashboard">
      <style jsx>{`
        .quantum-dashboard {
          position: relative;
          min-height: 100vh;
        }

        .quantum-hero {
          position: relative;
          margin-bottom: 4rem;
          padding: 2rem 0;
        }

        .quantum-title {
          font-family: 'Syne', sans-serif;
          font-size: clamp(3rem, 8vw, 6rem);
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: -0.03em;
          line-height: 0.9;
          background: linear-gradient(120deg, #00D9FF 0%, #FF0080 50%, #FFB800 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          position: relative;
          display: inline-block;
          animation: quantum-shift 8s ease-in-out infinite;
        }

        @keyframes quantum-shift {
          0%, 100% {
            filter: hue-rotate(0deg) brightness(1);
            transform: skew(0deg, 0deg);
          }
          25% {
            filter: hue-rotate(20deg) brightness(1.1);
            transform: skew(1deg, 0deg);
          }
          50% {
            filter: hue-rotate(-20deg) brightness(1.2);
            transform: skew(-1deg, 0deg);
          }
          75% {
            filter: hue-rotate(10deg) brightness(1.1);
            transform: skew(0.5deg, 0deg);
          }
        }

        .quantum-subtitle {
          font-family: 'Space Mono', monospace;
          font-size: 1rem;
          color: rgba(0, 217, 255, 0.7);
          letter-spacing: 0.2em;
          text-transform: uppercase;
          margin-top: 1rem;
          animation: blink 2s infinite;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .quantum-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 2rem;
          margin-bottom: 4rem;
        }

        .quantum-stat-card {
          position: relative;
          background: rgba(26, 31, 46, 0.6);
          backdrop-filter: blur(20px);
          border: 2px solid rgba(255, 255, 255, 0.1);
          padding: 2rem;
          overflow: hidden;
          cursor: pointer;
          transition: transform 0.4s cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.4s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.4s cubic-bezier(0.23, 1, 0.32, 1);
          opacity: 0;
          transform: translateY(30px) rotateX(-10deg);
        }

        .quantum-reveal.revealed {
          opacity: 1;
          transform: translateY(0) rotateX(0);
        }

        .quantum-stat-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: var(--bg-gradient);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.6s ease;
        }

        .quantum-stat-card:hover::before {
          transform: scaleX(1);
        }

        .quantum-stat-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: var(--bg-gradient);
          opacity: 0;
          transition: opacity 0.4s ease;
        }

        .quantum-stat-card:hover::after {
          opacity: 0.05;
        }

        .quantum-stat-card:hover {
          transform: translateY(-8px) scale(1.02);
          border-color: var(--border-color);
          box-shadow:
            0 20px 40px rgba(0, 217, 255, 0.2),
            0 0 60px rgba(255, 0, 128, 0.1),
            inset 0 0 30px rgba(255, 255, 255, 0.05);
        }

        .stat-icon {
          font-size: 2rem;
          color: var(--icon-color);
          margin-bottom: 1rem;
          animation: float 3s ease-in-out infinite;
          animation-delay: var(--delay);
        }

        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(10deg); }
        }

        .stat-label {
          font-family: 'Space Mono', monospace;
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: rgba(255, 255, 255, 0.5);
          margin-bottom: 0.5rem;
        }

        .stat-value {
          font-family: 'Syne', sans-serif;
          font-size: 3rem;
          font-weight: 800;
          color: var(--text-color);
          letter-spacing: -0.02em;
          position: relative;
          display: inline-block;
        }

        .stat-value::after {
          content: attr(data-value);
          position: absolute;
          top: 2px;
          left: 2px;
          color: var(--shadow-color);
          opacity: 0.3;
          z-index: -1;
          filter: blur(4px);
        }

        .quantum-alert {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: #FF0080;
          color: white;
          padding: 0.25rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          animation: pulse 1s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }

        .quantum-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 2rem;
          margin-top: 4rem;
        }

        .quantum-metric-card {
          background: linear-gradient(135deg,
            rgba(139, 92, 246, 0.1) 0%,
            rgba(0, 217, 255, 0.1) 100%);
          border: 1px solid rgba(139, 92, 246, 0.3);
          border-radius: 0;
          padding: 2.5rem;
          position: relative;
          overflow: hidden;
        }

        .quantum-metric-card::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(0, 217, 255, 0.1) 0%, transparent 70%);
          animation: rotate 20s linear infinite;
        }

        @keyframes rotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .metric-title {
          font-family: 'DM Sans', sans-serif;
          font-size: 1rem;
          color: rgba(255, 255, 255, 0.7);
          margin-bottom: 1rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }

        .metric-value {
          font-family: 'Syne', sans-serif;
          font-size: 4rem;
          font-weight: 800;
          background: linear-gradient(90deg, #00D9FF 0%, #A6FF00 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .metric-suffix {
          font-size: 2rem;
          opacity: 0.5;
        }

        .metric-description {
          font-family: 'Space Mono', monospace;
          font-size: 0.875rem;
          color: rgba(166, 255, 0, 0.7);
          margin-top: 0.5rem;
        }
      `}</style>

      <div className="quantum-hero">
        <h1 className="quantum-title">QUANTUM<br/>CONTROL</h1>
        <p className="quantum-subtitle">&gt;_ System Online // {new Date().toLocaleDateString('ko-KR')}</p>
      </div>

      <div className="quantum-grid">
        {statCards.map((card, index) => (
          <Link href={card.href} key={card.id}>
            <div
              className="quantum-stat-card quantum-reveal"
              style={{
                '--bg-gradient': card.bgGradient,
                '--border-color': `var(--quantum-${card.color})`,
                '--icon-color': `var(--quantum-${card.color})`,
                '--text-color': `var(--quantum-${card.color})`,
                '--shadow-color': `var(--quantum-${card.color})`,
                '--delay': `${index * 0.2}s`,
              } as any}
              onMouseEnter={() => setHoveredCard(card.id)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              {card.alert && <div className="quantum-alert">ALERT</div>}
              <div className="stat-icon">{card.icon}</div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value" data-value={card.value.toLocaleString()}>
                {hoveredCard === card.id ?
                  <span style={{ fontSize: '1.5rem', fontFamily: 'Space Mono' }}>
                    {Array.from(String(card.value)).map((digit, i) => (
                      <span
                        key={i}
                        style={{
                          display: 'inline-block',
                          animation: `flip 0.3s ease ${i * 0.05}s`,
                        }}
                      >
                        {digit}
                      </span>
                    ))}
                  </span>
                  : card.value.toLocaleString()
                }
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="quantum-metrics">
        <div className="quantum-metric-card">
          <div className="metric-title">Conversion Matrix</div>
          <div className="metric-value">
            {conversionRate}<span className="metric-suffix">%</span>
          </div>
          <div className="metric-description">
            {seminarPaidCount} / {totalCustomers} entities processed
          </div>
        </div>

        <div className="quantum-metric-card">
          <div className="metric-title">Revenue Stream</div>
          <div className="metric-value">
            {(totalIncentive / 1000).toFixed(1)}<span className="metric-suffix">K</span>
          </div>
          <div className="metric-description">
            Total incentive accumulated
          </div>
        </div>
      </div>
    </div>
  )
}