'use client'

import dynamic from 'next/dynamic'
import { useState, useEffect } from 'react'

// Vercel Best Practice: bundle-dynamic-imports - Heavy 컴포넌트는 dynamic import
const CustomerDetailModal = dynamic(
  () => import('@/components/CustomerDetailModal'),
  {
    loading: () => (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        role="dialog"
        aria-modal="true"
        aria-label="고객 정보 로딩 중"
      >
        <div className="rounded-xl flex items-center justify-center" style={{ width: '95vw', height: '92vh', maxWidth: '1600px', background: 'var(--aurora-surface-1)', border: '1px solid var(--aurora-border)' }}>
          <div className="text-center" style={{ color: 'var(--aurora-text-muted)' }} role="status">
            <svg className="animate-spin h-8 w-8 mx-auto mb-4" viewBox="0 0 24 24" aria-label="로딩 스피너">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-[15px]">고객 정보 로딩 중...</p>
            <span className="sr-only">데이터를 불러오는 중입니다. 잠시만 기다려주세요.</span>
          </div>
        </div>
      </div>
    ),
    ssr: false, // 클라이언트에서만 렌더링
  }
)

interface Props {
  customerId: string | null
  isAdmin: boolean
  detailTranslations: Record<string, string>
  onClose: () => void
}

export default function DynamicCustomerDetailModal(props: Props) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // 컴포넌트가 표시될 때만 로드
    if (props.customerId) {
      setMounted(true)
    }
  }, [props.customerId])

  if (!mounted || !props.customerId) return null

  return <CustomerDetailModal {...props} />
}