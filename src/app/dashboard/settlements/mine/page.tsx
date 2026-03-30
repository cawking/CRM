import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import IncentiveToggle from '@/components/IncentiveToggle'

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

export default async function MySettlementsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) notFound()

  const t = await getTranslations('mySettlements')
  const userId = user.id
  const { status, page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1', 10))
  const limit = 20

  const where: any = { consultantId: userId }
  if (status) where.status = status

  const [settlements, total, summaryRaw] = await Promise.all([
    prisma.settlement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        payment: {
          select: {
            membershipMonth: true,
            paidAt: true,
            customer: { select: { name: true } },
          },
        },
      },
    }),
    prisma.settlement.count({ where }),
    prisma.settlement.groupBy({
      by: ['status'],
      where: { consultantId: userId },
      _sum: { amount: true },
    }),
  ])

  const totalPages = Math.ceil(total / limit)
  const summaryMap = Object.fromEntries(summaryRaw.map((s) => [s.status, s._sum.amount ?? 0]))
  const totalEarned = (summaryMap['CONFIRMED'] ?? 0) + (summaryMap['PAID'] ?? 0)

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
        <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('subtitle')}</p>
      </div>

      <IncentiveToggle label={t('amountToggle')} showLabel={t('amountShow')} hideLabel={t('amountHide')}>
      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: t('statusPending'), value: summaryMap['PENDING'] ?? 0, color: 'rgb(234, 179, 8)' },
          { label: t('statusConfirmed'), value: totalEarned, color: 'var(--aurora-primary-light)' },
          { label: t('statusPaid'), value: summaryMap['PAID'] ?? 0, color: 'var(--aurora-emerald)' },
          { label: t('statusCancelled'), value: summaryMap['CANCELLED'] ?? 0, color: 'var(--aurora-text-secondary)' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--aurora-border)' }}>
            <p className="text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{stat.label}</p>
            <p className="incentive-amount text-xl font-bold tabular-nums" style={{ color: stat.color }}>
              {stat.value.toLocaleString()}
              <span className="text-[15px] font-normal ml-1" style={{ color: 'var(--aurora-text-muted)' }}>{t('won')}</span>
            </p>
          </div>
        ))}
      </div>

      {/* 필터 */}
      <form className="glass-card rounded-xl p-4 mb-4 flex gap-3 items-end" style={{ border: '1px solid var(--aurora-border)' }}>
        <div>
          <label className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('filterStatus')}</label>
          <select
            name="status"
            defaultValue={status ?? ''}
            className="text-[15px] rounded-lg px-3 py-1.5 focus:outline-none focus-visible:ring-2"
            style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
          >
            <option value="">{t('filterAll')}</option>
            <option value="PENDING">{t('statusPending')}</option>
            <option value="CONFIRMED">{t('statusConfirmed')}</option>
            <option value="PAID">{t('statusPaid')}</option>
            <option value="CANCELLED">{t('statusCancelled')}</option>
          </select>
        </div>
        <button
          type="submit"
          className="text-[15px] px-4 py-1.5 rounded-lg font-medium transition-colors"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {t('filterSearch')}
        </button>
      </form>

      {/* 테이블 */}
      <div className="glass-card rounded-xl overflow-hidden" style={{ border: '1px solid var(--aurora-border)' }}>
        {settlements.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--aurora-text-muted)' }}>
            <p>{t('noSettlements')}</p>
            <p className="text-[15px] mt-1">{t('noSettlementsHint')}</p>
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
            <tbody>
              {settlements.map((s) => (
                <tr key={s.id} className="transition-colors" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
                  <td className="px-4 py-3 text-[15px] tabular-nums whitespace-nowrap" style={{ color: 'var(--aurora-text-secondary)' }}>
                    {new Date(s.payment.paidAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text)' }}>{s.payment.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{s.payment.membershipMonth}{t('monthSuffix')}</td>
                  <td className="px-4 py-3 text-[15px] font-semibold tabular-nums" style={{ color: 'var(--aurora-primary-light)' }}>
                    <span className="incentive-amount">{s.amount.toLocaleString()}{t('won')}</span>
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{s.settleMonth}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[15px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status] ?? 'bg-gray-100/10 text-gray-400'}`}>
                      {t(STATUS_KEYS[s.status] as any) ?? s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      </IncentiveToggle>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{t('totalItems', { count: total })}</p>
          <div className="flex gap-2">
            {page > 1 && (
              <a href={`?status=${status ?? ''}&page=${page - 1}`} aria-label={`${t('prevPage')} - ${page - 1}`} className="text-[15px] px-3 py-1.5 rounded-lg transition-colors" style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}>
                {t('prevPage')}
              </a>
            )}
            <span className="text-[15px] px-3 py-1.5" style={{ color: 'var(--aurora-text-secondary)' }}>{page} / {totalPages}</span>
            {page < totalPages && (
              <a href={`?status=${status ?? ''}&page=${page + 1}`} aria-label={`${t('nextPage')} - ${page + 1}`} className="text-[15px] px-3 py-1.5 rounded-lg transition-colors" style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}>
                {t('nextPage')}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
