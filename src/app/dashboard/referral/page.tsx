import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ReferralCopyButton from '@/components/ReferralCopyButton'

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

export default async function ReferralPage() {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (!user) notFound()

  const userId = user.id
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  // Referral upsert
  const referral = await prisma.referral.upsert({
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
  })

  // 정산 요약
  const summaryRaw = await prisma.settlement.groupBy({
    by: ['status'],
    where: { consultantId: userId },
    _sum: { amount: true },
  })
  const summaryMap = Object.fromEntries(summaryRaw.map((s) => [s.status, s._sum.amount ?? 0]))

  const referralUrl = `${baseUrl}/ref/${referral.code}`
  const totalEarned = (summaryMap['CONFIRMED'] ?? 0) + (summaryMap['PAID'] ?? 0)

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">내 레퍼럴 링크</h1>
        <p className="text-sm text-gray-500 mt-1">고객에게 전달하면 결제 시 인센티브가 자동 적립됩니다.</p>
      </div>

      {/* 링크 카드 */}
      <div className="bg-white rounded-xl border border-blue-100 p-5 mb-6">
        <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">내 레퍼럴 URL</p>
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
          { label: '총 레퍼럴', value: referral._count.payments, unit: '건', color: 'text-blue-600' },
          { label: '대기 중', value: (summaryMap['PENDING'] ?? 0).toLocaleString(), unit: '원', color: 'text-yellow-600' },
          { label: '확정 적립금', value: totalEarned.toLocaleString(), unit: '원', color: 'text-green-600' },
          { label: '지급 완료', value: (summaryMap['PAID'] ?? 0).toLocaleString(), unit: '원', color: 'text-gray-600' },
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
        <p className="text-sm font-semibold text-amber-800 mb-2">인센티브 지급 기준</p>
        <div className="flex gap-4 text-sm text-amber-700">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-900">1회차</span>
            <span>첫 달 가입 → <strong>50,000원</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-900">2회차~</span>
            <span>매월 유지 → <strong>15,000원</strong></span>
          </div>
        </div>
        <p className="text-xs text-amber-600 mt-2">※ 결제일 기준 익익월(M+2) 1일에 정산 확정됩니다.</p>
      </div>

      {/* 최근 레퍼럴 결제 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-800">최근 레퍼럴 결제</h2>
        </div>
        {referral.payments.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p>아직 레퍼럴 결제가 없습니다.</p>
            <p className="text-sm mt-1">위 링크를 고객에게 공유해 보세요!</p>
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
              {referral.payments.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                    {new Date(p.paidAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {p.customer?.name ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {p.membershipMonth}회차
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-blue-600 tabular-nums">
                    {p.settlement ? `${p.settlement.amount.toLocaleString()}원` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {p.settlement?.settleMonth ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {p.settlement ? (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.settlement.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STATUS_LABELS[p.settlement.status] ?? p.settlement.status}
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
