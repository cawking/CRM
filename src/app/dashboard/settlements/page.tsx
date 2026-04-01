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
  PENDING: 'bg-yellow-100/10 text-yellow-400',
  CONFIRMED: 'bg-blue-100/10 text-blue-400',
  PAID: 'bg-green-100/10 text-green-400',
  CANCELLED: 'bg-gray-100/10 text-gray-400',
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
      select: {
        id: true,
        amount: true,
        status: true,
        settleMonth: true,
        createdAt: true,
        consultant: { select: { id: true, name: true } },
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
    prisma.settlement.findMany({
      select: { consultant: { select: { id: true, name: true } } },
      distinct: ['consultantId'],
      orderBy: { consultant: { name: 'asc' } },
    }).then((rows) => rows.map((r) => r.consultant)),
    prisma.settlement.count({
      where: { status: 'PENDING', payment: { settleAt: { lte: new Date() } } },
    }),
  ])

  const totalPages = Math.ceil(total / limit)
  const summaryMap = Object.fromEntries(summary.map((s) => [s.status, { amount: s._sum.amount ?? 0, count: s._count }]))

  const summaryCards = [
    { label: t('statusPending'), status: 'PENDING', color: 'rgb(234, 179, 8)' },
    { label: t('statusConfirmed'), status: 'CONFIRMED', color: 'var(--aurora-primary-light)' },
    { label: t('statusPaid'), status: 'PAID', color: 'var(--aurora-emerald)' },
    { label: t('statusCancelled'), status: 'CANCELLED', color: 'var(--aurora-text-secondary)' },
  ]

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
          <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('subtitle')}</p>
        </div>
        <BulkConfirmButton eligibleCount={eligibleCount} />
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((s) => (
          <div key={s.status} className="glass-card rounded-xl p-4" style={{ border: '1px solid var(--aurora-border)' }}>
            <p className="text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{s.label}</p>
            <p className="text-lg font-bold tabular-nums" style={{ color: s.color }}>
              {(summaryMap[s.status]?.amount ?? 0).toLocaleString()}
              <span className="text-[15px] font-normal ml-1" style={{ color: 'var(--aurora-text-muted)' }}>{t('won')}</span>
            </p>
            <p className="text-[15px] mt-0.5" style={{ color: 'var(--aurora-text-muted)' }}>{summaryMap[s.status]?.count ?? 0}{t('items')}</p>
          </div>
        ))}
      </div>

      <SettlementFilter
        consultants={consultants}
        currentStatus={status}
        currentSettleMonth={settleMonth}
        currentConsultantId={consultantId}
      />

      {/* 조교 현황 (정산 없을 때도 항상 표시) */}
      {settlements.length === 0 && consultants.length > 0 && (
        <div className="glass-card rounded-xl overflow-hidden mb-6" style={{ border: '1px solid var(--aurora-border)' }}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ background: 'var(--aurora-surface-3)', borderBottom: '1px solid var(--aurora-border)' }}>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>조교 현황</h2>
            <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>총 {consultants.length}명</span>
          </div>
          <table className="w-full text-[15px]">
            <thead>
              <tr style={{ background: 'var(--aurora-surface-2)', borderBottom: '1px solid var(--aurora-border)' }}>
                <th className="text-left px-4 py-2.5 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>조교명</th>
                <th className="text-center px-4 py-2.5 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>정산 내역</th>
              </tr>
            </thead>
            <tbody>
              {consultants.map((c) => (
                <tr key={c.id} className="transition-colors" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
                  <td className="px-4 py-2.5 text-[15px]" style={{ color: 'var(--aurora-text)' }}>{c.name}</td>
                  <td className="px-4 py-2.5 text-[15px] text-center" style={{ color: 'var(--aurora-text-muted)' }}>정산 내역 없음</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 테이블 */}
      <div className="glass-card rounded-xl overflow-hidden" style={{ border: '1px solid var(--aurora-border)' }}>
        {settlements.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--aurora-text-muted)' }}>
            <p>{t('noSettlements')}</p>
          </div>
        ) : (
          <table className="w-full text-[15px]">
            <thead>
              <tr style={{ background: 'var(--aurora-surface-3)', borderBottom: '1px solid var(--aurora-border)' }}>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colConsultant')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colCustomer')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colPaidAt')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colMonth')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colIncentive')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colSettleMonth')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colStatus')}</th>
                <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colAction')}</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((s) => (
                <tr key={s.id} className="transition-colors" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text)' }}>{s.consultant.name}</td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{s.payment.customer?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-[15px] tabular-nums whitespace-nowrap" style={{ color: 'var(--aurora-text-secondary)' }}>
                    {new Date(s.payment.paidAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{s.payment.membershipMonth}{t('monthSuffix')}</td>
                  <td className="px-4 py-3 text-[15px] font-semibold tabular-nums" style={{ color: 'var(--aurora-primary-light)' }}>
                    {s.amount.toLocaleString()}{t('won')}
                  </td>
                  <td className="px-4 py-3 text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{s.settleMonth}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[15px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status] ?? 'bg-gray-100/10 text-gray-400'}`}>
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
          <p className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{t('totalItems', { count: total })}</p>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page - 1}`}
                aria-label={`${t('prevPage')} - ${page - 1}`}
                className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
                style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
              >
                {t('prevPage')}
              </a>
            )}
            <span className="text-[15px] px-3 py-1.5" style={{ color: 'var(--aurora-text-secondary)' }}>{page} / {totalPages}</span>
            {page < totalPages && (
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page + 1}`}
                aria-label={`${t('nextPage')} - ${page + 1}`}
                className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
                style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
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
