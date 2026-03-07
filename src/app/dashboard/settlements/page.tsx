import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import BulkConfirmButton from '@/components/BulkConfirmButton'
import SettlementActions from '@/components/SettlementActions'
import SettlementFilter from '@/components/SettlementFilter'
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

export default async function SettlementsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; settleMonth?: string; consultantId?: string; page?: string }>
}) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user || user.role !== 'ADMIN') notFound()

  // async-parallel: 번역·searchParams를 먼저 시작, 쿼리와 병렬 실행
  const tPromise = getTranslations('settlements')
  const { status, settleMonth, consultantId, page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1', 10))
  const limit = 20

  const where: any = {}
  if (status) where.status = status
  if (settleMonth) where.settleMonth = settleMonth
  if (consultantId) where.consultantId = consultantId

  const [t, settlements, total, summary, consultants, eligibleCount] = await Promise.all([
    tPromise,
    prisma.settlement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        consultant: { select: { id: true, name: true, email: true } },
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
      _sum: { amount: true },
      _count: true,
    }),
    prisma.user.findMany({
      where: { role: 'CONSULTANT' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.settlement.count({
      where: { status: 'PENDING', payment: { settleAt: { lte: new Date() } } },
    }),
  ])

  const totalPages = Math.ceil(total / limit)
  const summaryMap = Object.fromEntries(summary.map((s) => [s.status, { amount: s._sum.amount ?? 0, count: s._count }]))

  const summaryCards = [
    { label: t('statusPending'), status: 'PENDING', color: 'text-yellow-600' },
    { label: t('statusConfirmed'), status: 'CONFIRMED', color: 'text-blue-600' },
    { label: t('statusPaid'), status: 'PAID', color: 'text-green-600' },
    { label: t('statusCancelled'), status: 'CANCELLED', color: 'text-gray-500' },
  ]

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
        </div>
        <BulkConfirmButton eligibleCount={eligibleCount} />
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((s) => (
          <div key={s.status} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className={`text-lg font-bold tabular-nums ${s.color}`}>
              {(summaryMap[s.status]?.amount ?? 0).toLocaleString()}
              <span className="text-sm font-normal text-gray-400 ml-1">{t('won')}</span>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">{summaryMap[s.status]?.count ?? 0}{t('items')}</p>
          </div>
        ))}
      </div>

      <SettlementFilter
        consultants={consultants}
        currentStatus={status}
        currentSettleMonth={settleMonth}
        currentConsultantId={consultantId}
      />

      {/* 테이블 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {settlements.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>{t('noSettlements')}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colConsultant')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colCustomer')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colPaidAt')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colMonth')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colIncentive')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colSettleMonth')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colStatus')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colAction')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {settlements.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-700">{s.consultant.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{s.payment.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    {new Date(s.payment.paidAt).toLocaleDateString('ko-KR')}
                  </td>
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
                  <td className="px-4 py-3">
                    <SettlementActions id={s.id} status={s.status} />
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
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page - 1}`}
                className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {t('prevPage')}
              </a>
            )}
            <span className="text-xs px-3 py-1.5 text-gray-500">{page} / {totalPages}</span>
            {page < totalPages && (
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page + 1}`}
                className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                {t('nextPage')}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
