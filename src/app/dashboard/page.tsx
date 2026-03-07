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

  return {
    totalCustomers, pendingCount, unassignedCount, activeCount, todayLogs,
    consultants, recentWebhooks,
    callStatusMap, noCallCount, seminarPaidCount,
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

        {/* 통화상태 현황 */}
        <div className="bg-white rounded-xl shadow-[var(--crm-card-shadow)] p-5 mb-8">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">{t('callStatusTitle')}</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[
              { label: t('callSuccess'), value: callStatusMap['성공(3분 이상)'] ?? 0, color: 'text-emerald-600', bg: 'bg-emerald-50/80', href: '/dashboard/customers?callStatus=%EC%84%B1%EA%B3%B5(3%EB%B6%84%20%EC%9D%B4%EC%83%81)' },
              { label: t('callAbsent'), value: callStatusMap['부재'] ?? 0, color: 'text-rose-500', bg: 'bg-rose-50/80', href: '/dashboard/customers?callStatus=%EB%B6%80%EC%9E%AC' },
              { label: t('callRejected'), value: callStatusMap['거절'] ?? 0, color: 'text-rose-700', bg: 'bg-rose-50/80', href: '/dashboard/customers?callStatus=%EA%B1%B0%EC%A0%88' },
              { label: t('callCallback'), value: callStatusMap['재통화'] ?? 0, color: 'text-indigo-600', bg: 'bg-indigo-50/80', href: '/dashboard/customers?callStatus=%EC%9E%AC%ED%86%B5%ED%99%94' },
              { label: t('callNoCall'), value: noCallCount, color: 'text-slate-500', bg: 'bg-slate-50/80', href: '/dashboard/customers?callStatus=__none__' },
              {
                label: t('seminarPaid'),
                value: seminarPaidCount,
                color: 'text-emerald-600',
                bg: 'bg-emerald-50/80',
                sub: totalCustomers > 0 ? `${((seminarPaidCount / totalCustomers) * 100).toFixed(1)}%` : '0%',
                href: undefined as string | undefined,
              },
            ].map((item) => {
              const content = (
                <div className={`${item.bg} rounded-xl p-3 text-center transition-all ${item.href ? 'hover:scale-[1.02] hover:shadow-sm' : ''}`}>
                  <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                  <p className={`text-xl font-bold tabular-nums ${item.color}`}>{item.value}</p>
                  {'sub' in item && item.sub && (
                    <p className="text-xs text-slate-400 mt-0.5">{item.sub}</p>
                  )}
                </div>
              )
              return item.href
                ? <Link key={item.label} href={item.href}>{content}</Link>
                : <div key={item.label}>{content}</div>
            })}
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
