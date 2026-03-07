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
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  PAID: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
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
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
      </div>

      {/* 링크 카드 */}
      <div className="bg-white rounded-xl border border-blue-100 p-5 mb-6">
        <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">{t('urlLabel')}</p>
        <div className="flex items-center gap-3">
          <code className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-blue-700 break-all font-mono truncate">
            {referralUrl}
          </code>
          <ReferralCopyButton url={referralUrl} />
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: t('totalReferrals'), value: referral._count.payments, unit: t('unit'), color: 'text-blue-600' },
          { label: t('pendingAmount'), value: (summaryMap['PENDING'] ?? 0).toLocaleString(), unit: t('won'), color: 'text-yellow-600' },
          { label: t('confirmedAmount'), value: totalEarned.toLocaleString(), unit: t('won'), color: 'text-green-600' },
          { label: t('paidAmount'), value: (summaryMap['PAID'] ?? 0).toLocaleString(), unit: t('won'), color: 'text-gray-600' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold tabular-nums ${stat.color}`}>
              {stat.value}
              <span className="text-sm font-normal text-gray-400 ml-1">{stat.unit}</span>
            </p>
          </div>
        ))}
      </div>

      {/* 인센티브 안내 */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <p className="text-sm font-semibold text-amber-800 mb-2">{t('incentiveTitle')}</p>
        <div className="flex gap-4 text-sm text-amber-700">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-900">{t('firstMonth')}</span>
            <span>{t('firstMonthDesc')} <strong>{t('firstMonthAmount')}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-900">{t('subsequentMonth')}</span>
            <span>{t('subsequentMonthDesc')} <strong>{t('subsequentMonthAmount')}</strong></span>
          </div>
        </div>
        <p className="text-xs text-amber-600 mt-2">{t('incentiveNote')}</p>
      </div>

      {/* 최근 레퍼럴 결제 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-800">{t('recentPayments')}</h2>
        </div>
        {referral.payments.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>{t('noPayments')}</p>
            <p className="text-sm mt-1">{t('noPaymentsHint')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colPaidAt')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colCustomer')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colMonth')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colIncentive')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colSettleMonth')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {referral.payments.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    {new Date(p.paidAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">{p.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{p.membershipMonth}{t('monthSuffix')}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-600 tabular-nums">
                    {p.settlement ? `${p.settlement.amount.toLocaleString()}${t('won')}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{p.settlement?.settleMonth ?? '—'}</td>
                  <td className="px-4 py-3">
                    {p.settlement ? (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.settlement.status] ?? 'bg-gray-100 text-gray-500'}`}>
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
