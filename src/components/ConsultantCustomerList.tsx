'use client'

import React from 'react'

type Customer = {
  id: string
  name: string
  phone: string | null
}

type ConsultantCustomerListProps = {
  showCustomers: boolean
  loadingCustomers: boolean
  customers: Customer[]
  onSelectCustomer?: (id: string) => void
}

function ConsultantCustomerList({
  showCustomers,
  loadingCustomers,
  customers,
  onSelectCustomer,
}: ConsultantCustomerListProps) {
  if (!showCustomers) return null

  return (
    <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--aurora-border)' }}>
      {loadingCustomers ? (
        <p className="text-[15px] text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>로딩 중…</p>
      ) : customers.length === 0 ? (
        <p className="text-[15px] text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>담당 고객이 없습니다.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {customers.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCustomer?.(c.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors text-[15px] cursor-pointer"
              style={{
                background: 'rgba(129,140,248,0.08)',
                border: '1px solid rgba(129,140,248,0.15)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(129,140,248,0.15)'
                e.currentTarget.style.borderColor = 'rgba(129,140,248,0.3)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(129,140,248,0.08)'
                e.currentTarget.style.borderColor = 'rgba(129,140,248,0.15)'
              }}
            >
              <span className="font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>
                {c.name}
              </span>
              {c.phone && (
                <span style={{ color: 'var(--aurora-text-muted)' }}>
                  {c.phone}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default React.memo(ConsultantCustomerList)
