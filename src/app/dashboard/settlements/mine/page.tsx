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
  PENDING: 'bg-yellow-100 text-yellow-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  PAID: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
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
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: t('statusPending'), value: summaryMap['PENDING'] ?? 0, color: 'text-yellow-600' },
          { label: t('statusConfirmed'), value: totalEarned, color: 'text-blue-600' },
          { label: t('statusPaid'), value: summaryMap['PAID'] ?? 0, color: 'text-green-600' },
          { label: t('statusCancelled'), value: summaryMap['CANCELLED'] ?? 0, color: 'text-gray-500' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold tabular-nums ${stat.color}`}>
              {stat.value.toLocaleString()}
              <span className="text-sm font-normal text-gray-400 ml-1">{t('won')}</span>
            </p>
          </div>
        ))}
      </div>

      {/* 필터 */}
      <form className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">{t('filterStatus')}</label>
          <select
            name="status"
            defaultValue={status ?? ''}
            className="text-sm text-gray-900 border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg font-medium transition-colors"
        >
          {t('filterSearch')}
        </button>
      </form>

      {/* 테이블 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {settlements.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>{t('noSettlements')}</p>
            <p className="text-sm mt-1">{t('noSettlementsHint')}</p>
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
              {settlements.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    {new Date(s.payment.paidAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">{s.payment.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{s.payment.membershipMonth}{t('monthSuffix')}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-600 tabular-nums">
                    {s.amount.toLocaleString()}{t('won')}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{s.settleMonth}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {t(STATUS_KEYS[s.status] as any) ?? s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-gray-500">{t('totalItems', { count: total })}</p>
          <div className="flex gap-2">
            {page > 1 && (
              <a href={`?status=${status ?? ''}&page=${page - 1}`} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50">
                {t('prevPage')}
              </a>
            )}
            <span className="text-xs px-3 py-1.5 text-gray-500">{page} / {totalPages}</span>
            {page < totalPages && (
              <a href={`?status=${status ?? ''}&page=${page + 1}`} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50">
                {t('nextPage')}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
