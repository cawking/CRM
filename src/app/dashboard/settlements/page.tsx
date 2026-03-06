import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import BulkConfirmButton from '@/components/BulkConfirmButton'
import SettlementActions from '@/components/SettlementActions'
import SettlementFilter from '@/components/SettlementFilter'

const STATUS_LABELS: Record<string, string> = {
  PENDING: '대기',
  CONFIRMED: '확정',
  PAID: '지급 완료',
  CANCELLED: '취소',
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

  const { status, settleMonth, consultantId, page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1', 10))
  const limit = 20

  const where: any = {}
  if (status) where.status = status
  if (settleMonth) where.settleMonth = settleMonth
  if (consultantId) where.consultantId = consultantId

  const [settlements, total, summary, consultants] = await Promise.all([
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
  ])

  const totalPages = Math.ceil(total / limit)
  const summaryMap = Object.fromEntries(summary.map((s) => [s.status, { amount: s._sum.amount ?? 0, count: s._count }]))

  const eligibleCount = await prisma.settlement.count({
    where: { status: 'PENDING', payment: { settleAt: { lte: new Date() } } },
  })

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">정산 관리</h1>
          <p className="text-sm text-gray-500 mt-1">조교 인센티브 정산 현황을 관리합니다.</p>
        </div>
        <BulkConfirmButton eligibleCount={eligibleCount} />
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: '대기 중', status: 'PENDING', color: 'text-yellow-600' },
          { label: '확정', status: 'CONFIRMED', color: 'text-blue-600' },
          { label: '지급 완료', status: 'PAID', color: 'text-green-600' },
          { label: '취소', status: 'CANCELLED', color: 'text-gray-500' },
        ].map((s) => (
          <div key={s.status} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className={`text-lg font-bold tabular-nums ${s.color}`}>
              {(summaryMap[s.status]?.amount ?? 0).toLocaleString()}
              <span className="text-sm font-normal text-gray-400 ml-1">원</span>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">{summaryMap[s.status]?.count ?? 0}건</p>
          </div>
        ))}
      </div>

      {/* 필터 */}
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
            <p>정산 내역이 없습니다.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">조교</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">고객</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">결제일</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">회차</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">인센티브</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">정산월</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">상태</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">액션</th>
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
                  <td className="px-4 py-3 text-xs text-gray-500">{s.payment.membershipMonth}회차</td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-600 tabular-nums">
                    {s.amount.toLocaleString()}원
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{s.settleMonth}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {STATUS_LABELS[s.status] ?? s.status}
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
          <p className="text-xs text-gray-500">총 {total}건</p>
          <div className="flex gap-2">
            {page > 1 && (
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page - 1}`}
                className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                ← 이전
              </a>
            )}
            <span className="text-xs px-3 py-1.5 text-gray-500">{page} / {totalPages}</span>
            {page < totalPages && (
              <a
                href={`?status=${status ?? ''}&settleMonth=${settleMonth ?? ''}&consultantId=${consultantId ?? ''}&page=${page + 1}`}
                className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                다음 →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
