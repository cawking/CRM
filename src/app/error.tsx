'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // 에러 로깅 (Sentry 등에 전송 가능)
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--aurora-bg)' }}>
      <div className="glass-card max-w-md w-full p-8 text-center">
        <div role="alert" aria-live="assertive">
          {/* 에러 아이콘 */}
          <div
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'var(--aurora-rose-glow)' }}
            aria-hidden="true"
          >
            <svg className="w-8 h-8" style={{ color: 'var(--aurora-rose)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>

          {/* 에러 메시지 */}
          <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--aurora-text)' }}>
            문제가 발생했습니다
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--aurora-text-secondary)' }}>
            예기치 않은 오류가 발생했습니다. 잠시 후 다시 시도해주세요.
          </p>

          {/* 에러 디테일 (개발 환경에서만 표시) */}
          {process.env.NODE_ENV === 'development' && error.message && (
            <details className="mb-6 text-left">
              <summary className="cursor-pointer text-xs" style={{ color: 'var(--aurora-text-muted)' }}>
                에러 상세 정보
              </summary>
              <pre className="mt-2 p-3 rounded-lg text-xs overflow-auto" style={{ background: 'var(--aurora-surface-3)' }}>
                {error.message}
                {error.digest && `\nDigest: ${error.digest}`}
              </pre>
            </details>
          )}

          {/* 액션 버튼 */}
          <div className="flex gap-3">
            <button
              onClick={() => reset()}
              className="flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-all active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
                color: '#fff'
              }}
              aria-label="페이지 다시 로드"
            >
              다시 시도
            </button>
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
              style={{
                background: 'var(--aurora-surface-4)',
                color: 'var(--aurora-text-secondary)'
              }}
              aria-label="대시보드로 이동"
            >
              홈으로
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}