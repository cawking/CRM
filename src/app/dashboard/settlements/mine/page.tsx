import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'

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

export default async function MySettlementsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) notFound()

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
        <h1 className="text-2xl font-bold text-gray-900">내 정산 내역</h1>
        <p className="text-sm text-gray-500 mt-1">레퍼럴 인센티브 적립 및 지급 현황입니다.</p>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: '대기 중', value: summaryMap['PENDING'] ?? 0, color: 'text-yellow-600' },
          { label: '확정 적립금', value: totalEarned, color: 'text-blue-600' },
          { label: '지급 완료', value: summaryMap['PAID'] ?? 0, color: 'text-green-600' },
          { label: '취소', value: summaryMap['CANCELLED'] ?? 0, color: 'text-gray-500' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold tabular-nums ${stat.color}`}>
              {stat.value.toLocaleString()}
              <span className="text-sm font-normal text-gray-400 ml-1">원</span>
            </p>
          </div>
        ))}
      </div>

      {/* 필터 */}
      <form className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">상태</label>
          <select
            name="status"
            defaultValue={status ?? ''}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체</option>
            <option value="PENDING">대기</option>
            <option value="CONFIRMED">확정</option>
            <option value="PAID">지급 완료</option>
            <option value="CANCELLED">취소</option>
          </select>
        </div>
        <button
          type="submit"
          className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg font-medium transition-colors"
        >
          조회
        </button>
      </form>

      {/* 테이블 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {settlements.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>정산 내역이 없습니다.</p>
            <p className="text-sm mt-1">레퍼럴 링크를 고객에게 공유해 인센티브를 적립해 보세요!</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">결제일</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">고객</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">회차</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">인센티브</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">정산월</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {settlements.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    {new Date(s.payment.paidAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {s.payment.customer?.name ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {s.payment.membershipMonth}회차
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-600 tabular-nums">
                    {s.amount.toLocaleString()}원
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{s.settleMonth}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[s.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {STATUS_LABELS[s.status] ?? s.status}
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
          <p className="text-xs text-gray-500">총 {total}건</p>
          <div className="flex gap-2">
            {page > 1 && (
              <a href={`?status=${status ?? ''}&page=${page - 1}`} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50">
                ← 이전
              </a>
            )}
            <span className="text-xs px-3 py-1.5 text-gray-500">{page} / {totalPages}</span>
            {page < totalPages && (
              <a href={`?status=${status ?? ''}&page=${page + 1}`} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50">
                다음 →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
