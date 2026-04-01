'use client'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <div className="text-center">
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--aurora-rose)' }}>
          오류가 발생했습니다
        </h2>
        <p className="text-[15px] mb-4" style={{ color: 'var(--aurora-text-muted)' }}>
          {error.message || '페이지를 불러오는 중 문제가 발생했습니다.'}
        </p>
      </div>
      <button
        onClick={reset}
        className="px-6 py-2 rounded-lg text-[15px] font-medium transition-colors"
        style={{ background: 'var(--aurora-primary)', color: '#fff' }}
      >
        다시 시도
      </button>
    </div>
  )
}
