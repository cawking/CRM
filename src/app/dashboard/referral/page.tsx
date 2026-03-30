import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ReferralCopyButton from '@/components/ReferralCopyButton'
import { getTranslations } from 'next-intl/server'

const STATUS_KEYS: Record<string, string> = {
  PENDING: 'statusPending',
  CONFIRMED: 'statusConfirmed',
  PAID: 'statusPaid',
  CANCELLED: 'statusCancelled',
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100/10 text-yellow-400',
  CONFIRMED: 'bg-blue-100/10 text-blue-400',
  PAID: 'bg-green-100/10 text-green-400',
  CANCELLED: 'bg-gray-100/10 text-gray-400',
}

export default async function ReferralPage() {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) notFound()

  const userId = user.id
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  // async-parallel: 번역, referral upsert, 정산 요약을 병렬 실행
  const [t, referral, summaryRaw] = await Promise.all([
    getTranslations('referral'),
    prisma.referral.upsert({
      where: { consultantId: userId },
      update: {},
      create: { consultantId: userId },
      include: {
        _count: { select: { payments: true } },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            settlement: { select: { amount: true, status: true, settleMonth: true } },
            customer: { select: { name: true } },
          },
        },
      },
    }),
    prisma.settlement.groupBy({
      by: ['status'],
      where: { consultantId: userId },
      _sum: { amount: true },
    }),
  ])
  const summaryMap = Object.fromEntries(summaryRaw.map((s) => [s.status, s._sum.amount ?? 0]))

  const referralUrl = `${baseUrl}/ref/${referral.code}`
  const totalEarned = (summaryMap['CONFIRMED'] ?? 0) + (summaryMap['PAID'] ?? 0)

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
        <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('subtitle')}</p>
      </div>

      {/* 링크 카드 */}
      <div className="glass-card rounded-xl p-5 mb-6" style={{ border: '1px solid var(--aurora-border)' }}>
        <p className="text-[15px] font-semibold mb-2 uppercase tracking-wide" style={{ color: 'var(--aurora-text-secondary)' }}>{t('urlLabel')}</p>
        <div className="flex items-center gap-3">
          <code className="flex-1 min-w-0 rounded-lg px-3 py-2 text-[15px] font-mono truncate" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-primary-light)' }}>
            {referralUrl}
          </code>
          <ReferralCopyButton url={referralUrl} />
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: t('totalReferrals'), value: referral._count.payments, unit: t('unit'), color: 'var(--aurora-primary-light)' },
          { label: t('pendingAmount'), value: (summaryMap['PENDING'] ?? 0).toLocaleString(), unit: t('won'), color: 'rgb(234, 179, 8)' },
          { label: t('confirmedAmount'), value: totalEarned.toLocaleString(), unit: t('won'), color: 'var(--aurora-emerald)' },
          { label: t('paidAmount'), value: (summaryMap['PAID'] ?? 0).toLocaleString(), unit: t('won'), color: 'var(--aurora-text-secondary)' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--aurora-border)' }}>
            <p className="text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{stat.label}</p>
            <p className="text-xl font-bold tabular-nums" style={{ color: stat.color }}>
              {stat.value}
              <span className="text-[15px] font-normal ml-1" style={{ color: 'var(--aurora-text-muted)' }}>{stat.unit}</span>
            </p>
          </div>
        ))}
      </div>

      {/* 인센티브 안내 */}
      <div className="rounded-xl p-4 mb-6" style={{ background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.25)' }}>
        <p className="text-[15px] font-semibold mb-2" style={{ color: 'var(--aurora-text)' }}>{t('incentiveTitle')}</p>
        <div className="flex gap-4 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>
          <div className="flex items-center gap-2">
            <span className="font-bold" style={{ color: 'var(--aurora-text)' }}>{t('firstMonth')}</span>
            <span>{t('firstMonthDesc')} <strong>{t('firstMonthAmount')}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold" style={{ color: 'var(--aurora-text)' }}>{t('subsequentMonth')}</span>
            <span>{t('subsequentMonthDesc')} <strong>{t('subsequentMonthAmount')}</strong></span>
          </div>
        </div>
        <p className="text-[15px] mt-2" style={{ color: 'var(--aurora-text-muted)' }}>{t('incentiveNote')}</p>
      </div>

      {/* 최근 레퍼럴 결제 */}
      <div className="glass-card rounded-xl overflow-hidden" style={{ border: '1px solid var(--aurora-border)' }}>
        <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
          <h2 className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('recentPayments')}</h2>
        </div>
        {referral.payments.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--aurora-text-muted)' }}>
            <p>{t('noPayments')}</p>
            <p className="text-[15px] mt-1">{t('noPaymentsHint')}</p>
          </div>
        ) : (
          <table className="w-full text-[15px]">
            <thead>
              <tr style={{ background: 'var(--aurora-surface-3)', borderBottom: '1px solid var(--aurora-border)' }}>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colPaidAt')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colCustomer')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colMonth')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colIncentive')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colSettleMonth')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colStatus')}</th>
              </tr>
            </thead>
            <tbody style={{ borderColor: 'var(--aurora-border)' }}>
              {referral.payments.map((p) => (
                <tr key={p.id} className="transition-colors" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
                  <td className="px-4 py-3 text-[15px] tabular-nums whitespace-nowrap" style={{ color: 'var(--aurora-text-secondary)' }}>
                    {new Date(p.paidAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text)' }}>{p.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{p.membershipMonth}{t('monthSuffix')}</td>
                  <td className="px-4 py-3 text-[15px] font-semibold tabular-nums" style={{ color: 'var(--aurora-primary-light)' }}>
                    {p.settlement ? `${p.settlement.amount.toLocaleString()}${t('won')}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{p.settlement?.settleMonth ?? '—'}</td>
                  <td className="px-4 py-3">
                    {p.settlement ? (
                      <span className={`text-[15px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.settlement.status] ?? 'bg-gray-100/10 text-gray-400'}`}>
                        {t(STATUS_KEYS[p.settlement.status] as any) ?? p.settlement.status}
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
