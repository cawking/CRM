'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function QuantumCustomerTable({ customers, isAdmin, translations: t }: any) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [hoveredRow, setHoveredRow] = useState<string | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    // Staggered row animation
    const rows = document.querySelectorAll('.quantum-row')
    rows.forEach((row, index) => {
      setTimeout(() => {
        row.classList.add('visible')
      }, index * 50)
    })
  }, [customers])

  if (!mounted) return null

  const statusColors: Record<string, string> = {
    ACTIVE: 'lime',
    PENDING: 'amber',
    UNASSIGNED: 'magenta',
    CLOSED: 'violet',
  }

  return (
    <>
      <style jsx>{`
        .quantum-table-container {
          position: relative;
          background: rgba(26, 31, 46, 0.4);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(0, 217, 255, 0.2);
          overflow: hidden;
        }

        .quantum-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }

        .quantum-thead {
          background: linear-gradient(90deg,
            rgba(139, 92, 246, 0.1) 0%,
            rgba(0, 217, 255, 0.1) 100%);
          border-bottom: 2px solid rgba(0, 217, 255, 0.3);
        }

        .quantum-th {
          padding: 1.5rem 1rem;
          text-align: left;
          font-family: 'Space Mono', monospace;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.15em;
          color: var(--quantum-cyan);
          position: relative;
        }

        .quantum-th::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          height: 2px;
          background: linear-gradient(90deg,
            transparent 0%,
            var(--quantum-cyan) 50%,
            transparent 100%);
          transform: scaleX(0);
          transition: transform 0.3s ease;
        }

        .quantum-th:hover::after {
          transform: scaleX(1);
        }

        .quantum-row {
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
          cursor: pointer;
          opacity: 0;
          transform: translateX(-20px);
        }

        .quantum-row.visible {
          opacity: 1;
          transform: translateX(0);
        }

        .quantum-row:hover {
          background: linear-gradient(90deg,
            rgba(0, 217, 255, 0.1) 0%,
            rgba(255, 0, 128, 0.05) 100%);
          transform: translateX(10px);
        }

        .quantum-row::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
          background: var(--quantum-gradient-cyber);
          transform: scaleY(0);
          transition: transform 0.3s ease;
        }

        .quantum-row:hover::before {
          transform: scaleY(1);
        }

        .quantum-td {
          padding: 1.25rem 1rem;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.9rem;
          color: rgba(255, 255, 255, 0.8);
          position: relative;
        }

        .customer-name {
          font-family: 'Syne', sans-serif;
          font-weight: 600;
          font-size: 1rem;
          color: rgba(255, 255, 255, 0.95);
          transition: color 0.3s ease;
        }

        .quantum-row:hover .customer-name {
          color: var(--quantum-cyan);
          text-shadow: 0 0 10px rgba(0, 217, 255, 0.5);
        }

        .customer-phone {
          font-family: 'Space Mono', monospace;
          font-size: 0.875rem;
          color: rgba(166, 255, 0, 0.7);
        }

        .status-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          font-family: 'Syne', sans-serif;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          background: linear-gradient(135deg,
            var(--status-color) 0%,
            transparent 100%);
          border: 1px solid var(--status-color);
          color: var(--status-color);
          position: relative;
          overflow: hidden;
        }

        .status-badge::before {
          content: '';
          position: absolute;
          inset: 0;
          background: var(--status-color);
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .status-badge:hover::before {
          opacity: 0.2;
        }

        .call-status {
          font-family: 'Space Mono', monospace;
          font-size: 0.75rem;
          color: var(--call-color);
          padding: 0.2rem 0.5rem;
          background: rgba(255, 255, 255, 0.05);
          border-left: 2px solid var(--call-color);
        }

        .seminar-indicator {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.25rem 0.5rem;
          background: linear-gradient(90deg,
            rgba(166, 255, 0, 0.1) 0%,
            transparent 100%);
          border: 1px solid rgba(166, 255, 0, 0.3);
        }

        .seminar-indicator.paid {
          color: var(--quantum-lime);
        }

        .seminar-indicator.unpaid {
          color: rgba(255, 255, 255, 0.3);
        }

        .consultant-chip {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          background: linear-gradient(135deg,
            rgba(139, 92, 246, 0.2) 0%,
            rgba(0, 217, 255, 0.1) 100%);
          border: 1px solid rgba(139, 92, 246, 0.3);
          font-family: 'DM Sans', sans-serif;
          font-size: 0.85rem;
          color: var(--quantum-violet);
        }

        .date-display {
          font-family: 'Space Mono', monospace;
          font-size: 0.8rem;
          color: rgba(255, 255, 255, 0.5);
          position: relative;
        }

        .date-display::before {
          content: '//';
          color: var(--quantum-cyan);
          margin-right: 0.25rem;
        }

        .admin-memo {
          font-family: 'DM Sans', sans-serif;
          font-size: 0.85rem;
          color: rgba(255, 184, 0, 0.7);
          max-width: 200px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .empty-state {
          padding: 4rem 2rem;
          text-align: center;
        }

        .empty-icon {
          font-size: 4rem;
          color: var(--quantum-cyan);
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.1);
          }
        }

        .empty-message {
          font-family: 'Syne', sans-serif;
          font-size: 1.5rem;
          color: rgba(255, 255, 255, 0.7);
          margin-top: 1rem;
        }

        .data-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 100px;
          height: 100px;
          background: radial-gradient(circle,
            var(--quantum-cyan) 0%,
            transparent 70%);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.5s ease;
        }

        .quantum-row:hover .data-glow {
          opacity: 0.3;
          animation: glow-pulse 1s ease-in-out infinite;
        }

        @keyframes glow-pulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            transform: translate(-50%, -50%) scale(1.5);
          }
        }
      `}</style>

      <div className="quantum-table-container">
        <table className="quantum-table">
          <thead className="quantum-thead">
            <tr>
              <th className="quantum-th">{t.colDate}</th>
              <th className="quantum-th">{t.colName}</th>
              <th className="quantum-th">{t.colPhone}</th>
              <th className="quantum-th">{t.colSeminarPaid}</th>
              <th className="quantum-th">{t.colCallStatus}</th>
              <th className="quantum-th">{t.colConsultant}</th>
              {isAdmin && <th className="quantum-th">{t.colAdminMemo}</th>}
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 7 : 6}>
                  <div className="empty-state">
                    <div className="empty-icon">◈</div>
                    <div className="empty-message">{t.noCustomers}</div>
                  </div>
                </td>
              </tr>
            ) : (
              customers.map((customer: any) => (
                <tr
                  key={customer.id}
                  className="quantum-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedCustomer(customer.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedCustomer(customer.id) } }}
                  onMouseEnter={() => setHoveredRow(customer.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                >
                  <td className="quantum-td">
                    <div className="date-display">
                      {new Date(customer.createdAt).toLocaleDateString('ko-KR')}
                    </div>
                  </td>
                  <td className="quantum-td">
                    <div className="customer-name">{customer.name}</div>
                    <div className="data-glow" />
                  </td>
                  <td className="quantum-td">
                    <div className="customer-phone">
                      {customer.phone || '---'}
                    </div>
                  </td>
                  <td className="quantum-td">
                    <div className={`seminar-indicator ${customer.seminarPaid ? 'paid' : 'unpaid'}`}>
                      <span>{customer.seminarPaid ? '◉' : '◯'}</span>
                      <span>{customer.seminarPaid ? t.paid : t.unpaid}</span>
                    </div>
                  </td>
                  <td className="quantum-td">
                    {customer.callStatus && (
                      <div
                        className="call-status"
                        style={{
                          '--call-color': customer.callStatus.includes('성공')
                            ? 'var(--quantum-lime)'
                            : customer.callStatus.includes('부재')
                            ? 'var(--quantum-magenta)'
                            : 'var(--quantum-amber)',
                        } as any}
                      >
                        {customer.callStatus}
                      </div>
                    )}
                  </td>
                  <td className="quantum-td">
                    {customer.assignments?.[0]?.consultant?.name && (
                      <div className="consultant-chip">
                        {customer.assignments[0].consultant.name}
                      </div>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="quantum-td">
                      {customer.adminMemo && (
                        <div className="admin-memo">{customer.adminMemo}</div>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}