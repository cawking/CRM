import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ReferralCheckoutButton from '@/components/ReferralCheckoutButton'

export default async function ReferralPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params

  const referral = await prisma.referral.findUnique({
    where: { code },
    include: { consultant: { select: { name: true } } },
  })

  if (!referral) notFound()

  return (
    <div className="min-h-screen flex items-center justify-center p-4 hero-gradient">
      <div className="glass-card rounded-2xl p-8 max-w-md w-full">
        {/* 로고/브랜드 */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}>
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--aurora-text)' }}>멤버십 가입</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>
            <span className="font-medium" style={{ color: 'var(--aurora-primary-light)' }}>{referral.consultant.name}</span> 님의 추천 링크
          </p>
        </div>

        {/* 혜택 안내 */}
        <div className="rounded-xl p-4 mb-6 space-y-2"
          style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.15)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--aurora-primary-light)' }}>멤버십 혜택</p>
          <ul className="text-sm space-y-1" style={{ color: 'var(--aurora-text-secondary)' }}>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" style={{ color: 'var(--aurora-emerald)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              전담 조교 1:1 상담 지원
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" style={{ color: 'var(--aurora-emerald)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              월 정기 구독으로 지속 관리
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" style={{ color: 'var(--aurora-emerald)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              언제든지 취소 가능
            </li>
          </ul>
        </div>

        {/* 결제 버튼 */}
        <ReferralCheckoutButton code={code} />

        <p className="text-xs text-center mt-4" style={{ color: 'var(--aurora-text-muted)' }}>
          결제는 Stripe를 통해 안전하게 처리됩니다.
        </p>
      </div>
    </div>
  )
}
