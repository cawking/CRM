import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import DashboardPoller from '@/components/DashboardPoller'

type ConsultantLoad = {
  id: string
  name: string
  email: string
  isActive: boolean
  isAssignable: boolean
  activeCount: number
}

async function getAdminStats() {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const [
    totalCustomers,
    pendingCount,
    unassignedCount,
    activeCount,
    todayLogs,
    consultantLoads,
    recentWebhooks,
    callStatusGroups,
    seminarPaidCount,
    settlementSummary,
  ] = await Promise.all([
    prisma.customer.count({ where: { deletedAt: null } }),
    prisma.customer.count({ where: { status: 'PENDING', deletedAt: null } }),
    prisma.customer.count({ where: { status: 'UNASSIGNED', deletedAt: null } }),
    prisma.customer.count({ where: { status: 'ACTIVE', deletedAt: null } }),
    prisma.consultationLog.count({
      where: { createdAt: { gte: todayStart } },
    }),
    prisma.user.findMany({
      where: { role: 'CONSULTANT' },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        isAssignable: true,
        assignments: {
          where: { activeTo: null },
          select: { id: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.webhookEvent.findMany({
      take: 5,
      orderBy: { processedAt: 'desc' },
      include: {
        customer: { select: { name: true } },
      },
    }),
    prisma.customer.groupBy({
      by: ['callStatus'],
      where: { deletedAt: null },
      _count: true,
    }),
    prisma.customer.count({ where: { deletedAt: null, seminarPaid: true } }),
    prisma.settlement.groupBy({
      by: ['status'],
      _sum: { amount: true },
    }),
  ])

  const consultants: ConsultantLoad[] = consultantLoads.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    isActive: u.isActive,
    isAssignable: u.isAssignable,
    activeCount: u.assignments.length,
  }))

  // 통화상태 통계 가공
  const callStatusMap: Record<string, number> = {}
  let noCallCount = 0
  for (const g of callStatusGroups) {
    if (g.callStatus) {
      callStatusMap[g.callStatus] = g._count
    } else {
      noCallCount = g._count
    }
  }

  // 정산(인센티브) 총액 집계
  const settlementTotalMap = Object.fromEntries(
    settlementSummary.map((s: any) => [s.status, s._sum.amount ?? 0])
  )
  const totalIncentive = (settlementTotalMap['PENDING'] ?? 0) + (settlementTotalMap['CONFIRMED'] ?? 0) + (settlementTotalMap['PAID'] ?? 0)
  const conversionRate = totalCustomers > 0 ? ((seminarPaidCount / totalCustomers) * 100).toFixed(1) : '0.0'

  return {
    totalCustomers, pendingCount, unassignedCount, activeCount, todayLogs,
    consultants, recentWebhooks,
    callStatusMap, noCallCount, seminarPaidCount,
    totalIncentive, conversionRate,
  }
}

async function getConsultantStats(consultantId: string) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const [myCustomers, myActiveLogs] = await Promise.all([
    prisma.customer.count({
      where: {
        deletedAt: null,
        assignments: { some: { consultantId, activeTo: null } },
      },
    }),
    prisma.consultationLog.count({
      where: {
        authorId: consultantId,
        createdAt: { gte: todayStart },
      },
    }),
  ])

  return { myCustomers, myActiveLogs }
}

function StatCard({
  label,
  value,
  color = 'text-slate-900',
  href,
  badge,
}: {
  label: string
  value: number
  color?: string
  href?: string
  badge?: React.ReactNode
}) {
  const content = (
    <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 card-hover stat-accent">
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        {badge}
      </div>
      <p className={`text-3xl font-bold mt-2 tabular-nums tracking-tight ${color}`}>{value.toLocaleString()}</p>
    </div>
  )
  return href ? <Link href={href}>{content}</Link> : content
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const user = session.user as any
  const isAdmin = user.role === 'ADMIN'

  // async-parallel: 번역과 통계 쿼리를 병렬 실행 (async-defer-await)
  const tPromise = getTranslations('dashboard')

  if (isAdmin) {
    const [t, {
      totalCustomers,
      pendingCount,
      unassignedCount,
      activeCount,
      todayLogs,
      consultants,
      recentWebhooks,
      callStatusMap,
      noCallCount,
      seminarPaidCount,
      totalIncentive,
      conversionRate,
    }] = await Promise.all([tPromise, getAdminStats()])

    // js-combine-iterations: max 계산을 map 루프 밖으로 호이스트 (O(n²) → O(n))
    const maxActiveCount = Math.max(...consultants.map((x) => x.activeCount), 1)

    return (
      <div className="animate-fade-in">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('adminTitle')}</h1>
            <p className="text-sm text-slate-500 mt-1">{t('adminSubtitle')}</p>
          </div>
          <DashboardPoller />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard label={t('totalCustomers')} value={totalCustomers} href="/dashboard/customers" />
          <StatCard label={t('pendingLabel')} value={pendingCount} color="text-amber-600" href="/dashboard/customers?status=PENDING" />
          <StatCard label={t('activeLabel')} value={activeCount} color="text-emerald-600" href="/dashboard/customers?status=ACTIVE" />
          <StatCard
            label={t('unassignedLabel')}
            value={unassignedCount}
            color={unassignedCount > 0 ? 'text-rose-600' : 'text-slate-900'}
            href="/dashboard/customers?status=UNASSIGNED"
            badge={
              unassignedCount > 0 ? (
                <span className="text-xs bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full font-medium ring-1 ring-rose-200/50">
                  {t('unassignedAlert')}
                </span>
              ) : undefined
            }
          />
          <StatCard label={t('todayLogs')} value={todayLogs} color="text-indigo-600" />
        </div>

        {/* 결제 전환율 + 인센티브 현황 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 card-hover stat-accent">
            <p className="text-sm text-slate-500 font-medium">{t('conversionRate')}</p>
            <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight text-teal-600">
              {conversionRate}<span className="text-lg">%</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">{t('conversionRateDesc', { paid: seminarPaidCount, total: totalCustomers })}</p>
          </div>
          <Link href="/dashboard/customers?seminarPaid=true">
            <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 card-hover stat-accent h-full">
              <p className="text-sm text-slate-500 font-medium">{t('seminarPaid')}</p>
              <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight text-emerald-600">
                {seminarPaidCount.toLocaleString()}<span className="text-lg text-slate-400 ml-0.5">{t('personUnit')}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {totalCustomers > 0 ? `${((seminarPaidCount / totalCustomers) * 100).toFixed(1)}%` : '0%'} {t('ofTotal')}
              </p>
            </div>
          </Link>
          <Link href="/dashboard/settlements">
            <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 card-hover stat-accent h-full">
              <p className="text-sm text-slate-500 font-medium">{t('totalIncentive')}</p>
              <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight text-violet-600">
                {totalIncentive.toLocaleString()}<span className="text-lg ml-0.5">{t('currencyUnit')}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">{t('totalIncentiveDesc')}</p>
            </div>
          </Link>
        </div>

        {/* 통화상태 3그룹 */}
        <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 mb-8">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">{t('callStatusTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* 대기중 */}
            <div className="bg-slate-50/80 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-slate-700">{t('callGroupWaiting')}</p>
                <p className="text-2xl font-bold tabular-nums text-slate-600">{noCallCount}</p>
              </div>
              <Link href="/dashboard/customers?callStatus=__none__" className="block">
                <div className="flex items-center justify-between text-xs py-1.5 px-2 rounded-lg hover:bg-slate-100 transition-colors">
                  <span className="text-slate-500">{t('callNoCall')}</span>
                  <span className="font-semibold text-slate-600 tabular-nums">{noCallCount}</span>
                </div>
              </Link>
            </div>

            {/* 상담진행 */}
            <div className="bg-emerald-50/80 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-emerald-700">{t('callGroupInProgress')}</p>
                <p className="text-2xl font-bold tabular-nums text-emerald-600">
                  {(callStatusMap['성공(3분 이상)'] ?? 0) + (callStatusMap['재통화'] ?? 0) + (callStatusMap['세미나결제'] ?? 0)}
                </p>
              </div>
              {[
                { label: t('callSuccess'), value: callStatusMap['성공(3분 이상)'] ?? 0, href: '/dashboard/customers?callStatus=%EC%84%B1%EA%B3%B5(3%EB%B6%84%20%EC%9D%B4%EC%83%81)' },
                { label: t('callCallback'), value: callStatusMap['재통화'] ?? 0, href: '/dashboard/customers?callStatus=%EC%9E%AC%ED%86%B5%ED%99%94' },
                { label: t('callSeminarPaid'), value: callStatusMap['세미나결제'] ?? 0, href: '/dashboard/customers?callStatus=%EC%84%B8%EB%AF%B8%EB%82%98%EA%B2%B0%EC%A0%9C' },
              ].map((item) => (
                <Link key={item.label} href={item.href} className="block">
                  <div className="flex items-center justify-between text-xs py-1.5 px-2 rounded-lg hover:bg-emerald-100/60 transition-colors">
                    <span className="text-emerald-600">{item.label}</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">{item.value}</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* 종료/이탈 */}
            <div className="bg-rose-50/80 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-rose-700">{t('callGroupEnded')}</p>
                <p className="text-2xl font-bold tabular-nums text-rose-600">
                  {(callStatusMap['부재'] ?? 0) + (callStatusMap['거절'] ?? 0)}
                </p>
              </div>
              {[
                { label: t('callAbsent'), value: callStatusMap['부재'] ?? 0, href: '/dashboard/customers?callStatus=%EB%B6%80%EC%9E%AC' },
                { label: t('callRejected'), value: callStatusMap['거절'] ?? 0, href: '/dashboard/customers?callStatus=%EA%B1%B0%EC%A0%88' },
              ].map((item) => (
                <Link key={item.label} href={item.href} className="block">
                  <div className="flex items-center justify-between text-xs py-1.5 px-2 rounded-lg hover:bg-rose-100/60 transition-colors">
                    <span className="text-rose-600">{item.label}</span>
                    <span className="font-semibold text-rose-700 tabular-nums">{item.value}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-[var(--crm-card-shadow)]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">{t('consultantLoad')}</h2>
              <span className="text-xs text-slate-400">{t('assignmentBasis')}</span>
            </div>

            {consultants.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-400 text-sm">{t('noConsultants')}</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {consultants.map((c) => {
                  const barWidth = Math.min((c.activeCount / maxActiveCount) * 100, 100)
                  return (
                    <div key={c.id} className="px-5 py-3.5">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-800">{c.name}</span>
                          <span className="text-xs text-slate-400">{c.email}</span>
                          {!c.isActive && (
                            <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{t('inactive')}</span>
                          )}
                          {c.isActive && !c.isAssignable && (
                            <span className="text-xs bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-full">{t('assignmentPaused')}</span>
                          )}
                        </div>
                        <span className={`text-sm font-bold tabular-nums ${c.activeCount > 0 ? 'text-indigo-600' : 'text-slate-400'}`}>
                          {t('persons', { count: c.activeCount })}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-[width] duration-300 bg-gradient-to-r from-indigo-500 to-indigo-400"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {consultants.length > 0 && (
              <div className="px-5 py-3 bg-slate-50/50 rounded-b-xl border-t border-slate-100 flex justify-between">
                <span className="text-xs text-slate-500">{t('totalConsultants', { count: consultants.length })}</span>
                <span className="text-xs text-slate-500">
                  {t('avgPerConsultant', {
                    avg: consultants.length > 0
                      ? (consultants.reduce((s, c) => s + c.activeCount, 0) / consultants.length).toFixed(1)
                      : '0',
                  })}
                </span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)]">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">{t('recentWebhooks')}</h2>
            </div>

            {recentWebhooks.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-400 text-sm">{t('noWebhooks')}</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {recentWebhooks.map((evt) => (
                  <div key={evt.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-700 truncate">
                          {evt.customer?.name ?? t('unknownCustomer')}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5 font-mono truncate">{evt.eventType}</p>
                      </div>
                      <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${
                        evt.status === 'PROCESSED' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/50' : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/50'
                      }`}>
                        {evt.status === 'PROCESSED' ? t('webhookProcessed') : t('webhookFailed')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(evt.processedAt).toLocaleString('ko-KR', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // async-parallel: consultant 브랜치에서도 번역과 통계를 병렬 실행
  const [t, { myCustomers, myActiveLogs }] = await Promise.all([
    tPromise,
    getConsultantStats(user.id),
  ])

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('consultantTitle')}</h1>
          <p className="text-sm text-slate-500 mt-1">{t('consultantSubtitle', { name: user.name ?? user.email })}</p>
        </div>
        <DashboardPoller />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <StatCard label={t('myCustomers')} value={myCustomers} color="text-indigo-600" href="/dashboard/customers" />
        <StatCard label={t('myTodayLogs')} value={myActiveLogs} color="text-emerald-600" />
      </div>

      <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5">
        <p className="text-sm font-medium text-slate-700 mb-3">{t('quickNav')}</p>
        <div className="flex gap-3">
          <Link
            href="/dashboard/customers"
            className="text-sm bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg transition-colors font-medium"
          >
            {t('goToCustomers')}
          </Link>
        </div>
      </div>
    </div>
  )
}
