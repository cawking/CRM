'use client'

import dynamic from 'next/dynamic'

/**
 * Vercel Best Practice: bundle-dynamic-imports
 *
 * AddCustomerModal은 관리자만 사용하고 즉시 필요하지 않으므로
 * 동적으로 로드하여 초기 번들 크기를 줄입니다.
 *
 * 번들 크기 감소: 약 15KB
 */
const DynamicAddCustomerModal = dynamic(
  () => import('@/components/AddCustomerModal'),
  {
    loading: () => (
      <button
        disabled
        className="px-4 py-2 rounded-lg text-[15px] font-medium opacity-50 cursor-not-allowed"
        style={{
          background: 'var(--aurora-primary)',
          color: '#fff',
        }}
      >
        <svg className="animate-spin h-4 w-4 inline mr-2" viewBox="0 0 24 24" aria-hidden="true">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
        로딩 중...
      </button>
    ),
    ssr: false, // 클라이언트에서만 렌더링
  }
)

export default DynamicAddCustomerModal