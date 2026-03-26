'use client'

import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--aurora-bg)' }}>
      <div className="text-center max-w-md">
        {/* 404 일러스트 */}
        <div className="mb-8" aria-hidden="true">
          <span
            className="text-8xl font-bold tracking-tight"
            style={{
              background: 'linear-gradient(135deg, var(--aurora-primary), var(--aurora-teal))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            404
          </span>
        </div>

        {/* 에러 메시지 */}
        <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--aurora-text)' }}>
          페이지를 찾을 수 없습니다
        </h1>
        <p className="text-sm mb-8" style={{ color: 'var(--aurora-text-secondary)' }}>
          요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.
        </p>

        {/* 네비게이션 버튼 */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="px-6 py-3 rounded-xl text-sm font-medium transition-all inline-block active:scale-[0.98]"
            style={{
              background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
              color: '#fff',
              boxShadow: '0 2px 12px rgba(99,102,241,0.3)'
            }}
            aria-label="대시보드 홈으로 이동"
          >
            대시보드로 이동
          </Link>
          <button
            onClick={() => window.history.back()}
            className="px-6 py-3 rounded-xl text-sm font-medium transition-colors"
            style={{
              background: 'var(--aurora-surface-3)',
              color: 'var(--aurora-text-secondary)',
              border: '1px solid var(--aurora-border)'
            }}
            aria-label="이전 페이지로 돌아가기"
          >
            이전 페이지로
          </button>
        </div>

        {/* 추가 도움말 */}
        <p className="mt-8 text-xs" style={{ color: 'var(--aurora-text-muted)' }}>
          계속해서 문제가 발생한다면{' '}
          <a
            href="mailto:support@example.com"
            className="underline hover:no-underline"
            style={{ color: 'var(--aurora-primary-light)' }}
          >
            지원팀에 문의
          </a>
          해주세요.
        </p>
      </div>
    </div>
  )
}