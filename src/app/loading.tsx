export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--aurora-bg)' }}>
      <div className="text-center" role="status" aria-live="polite">
        {/* 로딩 스피너 */}
        <div className="inline-flex items-center justify-center mb-4">
          <svg
            className="animate-spin h-12 w-12"
            style={{ color: 'var(--aurora-primary)' }}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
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
        </div>

        {/* 로딩 메시지 */}
        <p className="text-sm" style={{ color: 'var(--aurora-text-secondary)' }}>
          페이지를 불러오는 중...
        </p>

        {/* 스크린 리더용 메시지 */}
        <span className="sr-only">페이지를 불러오고 있습니다. 잠시만 기다려주세요.</span>
      </div>
    </div>
  )
}