import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DashboardPoller from '@/components/DashboardPoller'
import { getCachedSession, getCachedTranslations, getCachedDashboardStats } from '@/lib/cache'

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
    totalCustomers, pendingCount, unassignedCount, activeCount, todayLogs,
    consultantLoads, recentWebhooks, callStatusGroups, seminarPaidCount, settlementSummary,
  ] = await Promise.all([
    prisma.customer.count({ where: { deletedAt: null } }),
    prisma.customer.count({ where: { status: 'PENDING', deletedAt: null } }),
    prisma.customer.count({ where: { status: 'UNASSIGNED', deletedAt: null } }),
    prisma.customer.count({ where: { status: 'ACTIVE', deletedAt: null } }),
    prisma.consultationLog.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.user.findMany({
      where: { role: 'CONSULTANT' },
      select: {
        id: true, name: true, email: true, isActive: true, isAssignable: true,
        assignments: { where: { activeTo: null }, select: { id: true } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.webhookEvent.findMany({
      take: 5, orderBy: { processedAt: 'desc' },
      include: { customer: { select: { name: true } } },
    }),
    prisma.customer.groupBy({ by: ['callStatus'], where: { deletedAt: null }, _count: true }),
    prisma.customer.count({ where: { deletedAt: null, seminarPaid: true } }),
    prisma.settlement.groupBy({ by: ['status'], _sum: { amount: true } }),
  ])

  const consultants: ConsultantLoad[] = consultantLoads.map((u) => ({
    id: u.id, name: u.name, email: u.email, isActive: u.isActive, isAssignable: u.isAssignable, activeCount: u.assignments.length,
  }))

  const callStatusMap: Record<string, number> = {}
  let noCallCount = 0
  for (const g of callStatusGroups) {
    if (g.callStatus) callStatusMap[g.callStatus] = g._count
    else noCallCount = g._count
  }

  const settlementTotalMap = Object.fromEntries(settlementSummary.map((s: any) => [s.status, s._sum.amount ?? 0]))
  const totalIncentive = (settlementTotalMap['PENDING'] ?? 0) + (settlementTotalMap['CONFIRMED'] ?? 0) + (settlementTotalMap['PAID'] ?? 0)
  const conversionRate = totalCustomers > 0 ? ((seminarPaidCount / totalCustomers) * 100).toFixed(1) : '0.0'

  return { totalCustomers, pendingCount, unassignedCount, activeCount, todayLogs, consultants, recentWebhooks, callStatusMap, noCallCount, seminarPaidCount, totalIncentive, conversionRate }
}

async function getConsultantStats(consultantId: string) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const [myCustomers, myActiveLogs] = await Promise.all([
    prisma.customer.count({ where: { deletedAt: null, assignments: { some: { consultantId, activeTo: null } } } }),
    prisma.consultationLog.count({ where: { authorId: consultantId, createdAt: { gte: todayStart } } }),
  ])
  return { myCustomers, myActiveLogs }
}

function StatCard({ label, value, color, href, badge }: { label: string; value: number; color?: string; href?: string; badge?: React.ReactNode }) {
  const content = (
    <div className="glass-card p-5 card-hover stat-accent">
      <div className="flex items-start justify-between">
        <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{label}</p>
        {badge}
      </div>
      <p className={`text-3xl font-bold mt-2 tabular-nums tracking-tight ${color ?? ''}`} style={{ fontFamily: 'var(--font-display)', color: color ? undefined : 'var(--aurora-text)' }}>
        {value.toLocaleString()}
      </p>
    </div>
  )
  return href ? <Link href={href}>{content}</Link> : content
}

export default async function AnalyticsPage() {
  const session = await getCachedSession()
  if (!session) redirect('/login')

  const user = session.user as any
  const isAdmin = user.role === 'ADMIN'
  const tPromise = getCachedTranslations('dashboard')

  if (isAdmin) {
    const [t, stats] = await Promise.all([
      tPromise,
      getAdminStats()
    ])
    const { totalCustomers, pendingCount, unassignedCount, activeCount, todayLogs, consultants, recentWebhooks, callStatusMap, noCallCount, seminarPaidCount, totalIncentive, conversionRate } = stats
    const maxActiveCount = Math.max(...consultants.map((x) => x.activeCount), 1)

    return (
      <div className="animate-fade-in">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('adminTitle')}</h1>
            <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('adminSubtitle')}</p>
          </div>
          <DashboardPoller />
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard label={t('totalCustomers')} value={totalCustomers} href="/dashboard/customers" />
          <StatCard label={t('pendingLabel')} value={pendingCount} color="var(--aurora-amber)" href="/dashboard/customers?status=PENDING" />
          <StatCard label={t('activeLabel')} value={activeCount} color="var(--aurora-emerald)" href="/dashboard/customers?status=ACTIVE" />
          <StatCard
            label={t('unassignedLabel')} value={unassignedCount}
            color={unassignedCount > 0 ? 'var(--aurora-rose)' : undefined}
            href="/dashboard/customers?status=UNASSIGNED"
            badge={unassignedCount > 0 ? (
              <span className="text-[15px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}>
                {t('unassignedAlert')}
              </span>
            ) : undefined}
          />
          <StatCard label={t('todayLogs')} value={todayLogs} color="var(--aurora-primary-light)" />
        </div>

        {/* Conversion + incentive */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="glass-card p-5 card-hover stat-accent">
            <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{t('conversionRate')}</p>
            <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-teal)' }}>
              {conversionRate}<span className="text-lg" style={{ color: 'var(--aurora-text-muted)' }}>%</span>
            </p>
            <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-muted)' }}>{t('conversionRateDesc', { paid: seminarPaidCount, total: totalCustomers })}</p>
          </div>
          <Link href="/dashboard/customers?seminarPaid=true">
            <div className="glass-card p-5 card-hover stat-accent h-full">
              <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{t('seminarPaid')}</p>
              <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-emerald)' }}>
                {seminarPaidCount.toLocaleString()}<span className="text-lg ml-0.5" style={{ color: 'var(--aurora-text-muted)' }}>{t('personUnit')}</span>
              </p>
              <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-muted)' }}>
                {totalCustomers > 0 ? `${((seminarPaidCount / totalCustomers) * 100).toFixed(1)}%` : '0%'} {t('ofTotal')}
              </p>
            </div>
          </Link>
          <Link href="/dashboard/settlements">
            <div className="glass-card p-5 card-hover stat-accent h-full">
              <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{t('totalIncentive')}</p>
              <p className="text-3xl font-bold mt-2 tabular-nums tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-primary-light)' }}>
                {totalIncentive.toLocaleString()}<span className="text-lg ml-0.5" style={{ color: 'var(--aurora-text-muted)' }}>{t('currencyUnit')}</span>
              </p>
              <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-muted)' }}>{t('totalIncentiveDesc')}</p>
            </div>
          </Link>
        </div>

        {/* Call status */}
        <div className="glass-card p-5 mb-8">
          <h2 className="text-[15px] font-semibold mb-4" style={{ color: 'var(--aurora-text)' }}>{t('callStatusTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Waiting */}
            <div className="rounded-xl p-4" style={{ background: 'var(--aurora-surface-3)' }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('callGroupWaiting')}</p>
                <p className="text-2xl font-bold tabular-nums" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-text-secondary)' }}>{noCallCount}</p>
              </div>
              <Link href="/dashboard/customers?callStatus=__none__" className="block">
                <div className="flex items-center justify-between text-[15px] py-1.5 px-2 rounded-lg transition-colors" style={{ color: 'var(--aurora-text-muted)' }}>
                  <span>{t('callNoCall')}</span>
                  <span className="font-semibold tabular-nums" style={{ color: 'var(--aurora-text-secondary)' }}>{noCallCount}</span>
                </div>
              </Link>
            </div>

            {/* In progress */}
            <div className="rounded-xl p-4" style={{ background: 'rgba(52, 211, 153, 0.06)', border: '1px solid rgba(52, 211, 153, 0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[15px] font-semibold" style={{ color: 'var(--aurora-emerald)' }}>{t('callGroupInProgress')}</p>
                <p className="text-2xl font-bold tabular-nums" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-emerald)' }}>
                  {(callStatusMap['성공(3분 이상)'] ?? 0) + (callStatusMap['재통화'] ?? 0) + (callStatusMap['세미나결제'] ?? 0)}
                </p>
              </div>
              {[
                { label: t('callSuccess'), value: callStatusMap['성공(3분 이상)'] ?? 0, href: '/dashboard/customers?callStatus=%EC%84%B1%EA%B3%B5(3%EB%B6%84%20%EC%9D%B4%EC%83%81)' },
                { label: t('callCallback'), value: callStatusMap['재통화'] ?? 0, href: '/dashboard/customers?callStatus=%EC%9E%AC%ED%86%B5%ED%99%94' },
                { label: t('callSeminarPaid'), value: callStatusMap['세미나결제'] ?? 0, href: '/dashboard/customers?callStatus=%EC%84%B8%EB%AF%B8%EB%82%98%EA%B2%B0%EC%A0%9C' },
              ].map((item) => (
                <Link key={item.label} href={item.href} className="block">
                  <div className="flex items-center justify-between text-[15px] py-1.5 px-2 rounded-lg hover:bg-white/5 transition-colors">
                    <span style={{ color: 'rgba(52, 211, 153, 0.7)' }}>{item.label}</span>
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--aurora-emerald)' }}>{item.value}</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Ended */}
            <div className="rounded-xl p-4" style={{ background: 'rgba(251, 113, 133, 0.06)', border: '1px solid rgba(251, 113, 133, 0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[15px] font-semibold" style={{ color: 'var(--aurora-rose)' }}>{t('callGroupEnded')}</p>
                <p className="text-2xl font-bold tabular-nums" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-rose)' }}>
                  {(callStatusMap['부재'] ?? 0) + (callStatusMap['거절'] ?? 0)}
                </p>
              </div>
              {[
                { label: t('callAbsent'), value: callStatusMap['부재'] ?? 0, href: '/dashboard/customers?callStatus=%EB%B6%80%EC%9E%AC' },
                { label: t('callRejected'), value: callStatusMap['거절'] ?? 0, href: '/dashboard/customers?callStatus=%EA%B1%B0%EC%A0%88' },
              ].map((item) => (
                <Link key={item.label} href={item.href} className="block">
                  <div className="flex items-center justify-between text-[15px] py-1.5 px-2 rounded-lg hover:bg-white/5 transition-colors">
                    <span style={{ color: 'rgba(251, 113, 133, 0.7)' }}>{item.label}</span>
                    <span className="font-semibold tabular-nums" style={{ color: 'var(--aurora-rose)' }}>{item.value}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Consultant load */}
          <div className="lg:col-span-2 glass-card">
            <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
              <h2 className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('consultantLoad')}</h2>
              <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('assignmentBasis')}</span>
            </div>

            {consultants.length === 0 ? (
              <div className="px-5 py-8 text-center text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('noConsultants')}</div>
            ) : (
              <div>
                {consultants.map((c, i) => {
                  const barWidth = Math.min((c.activeCount / maxActiveCount) * 100, 100)
                  return (
                    <div key={c.id} className="px-5 py-3.5" style={{ borderBottom: i < consultants.length - 1 ? '1px solid var(--aurora-border)' : 'none' }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text)' }}>{c.name}</span>
                          <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{c.email}</span>
                          {!c.isActive && (
                            <span className="text-[15px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}>{t('inactive')}</span>
                          )}
                          {c.isActive && !c.isAssignable && (
                            <span className="text-[15px] px-1.5 py-0.5 rounded-full" style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>{t('assignmentPaused')}</span>
                          )}
                        </div>
                        <span className="text-[15px] font-bold tabular-nums" style={{ color: c.activeCount > 0 ? 'var(--aurora-primary-light)' : 'var(--aurora-text-muted)' }}>
                          {t('persons', { count: c.activeCount })}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--aurora-surface-4)' }}>
                        <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${barWidth}%`, background: 'linear-gradient(90deg, var(--aurora-primary-dark), var(--aurora-primary))' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {consultants.length > 0 && (
              <div className="px-5 py-3 rounded-b-2xl flex justify-between" style={{ background: 'var(--aurora-surface-1)', borderTop: '1px solid var(--aurora-border)' }}>
                <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('totalConsultants', { count: consultants.length })}</span>
                <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>
                  {t('avgPerConsultant', { avg: consultants.length > 0 ? (consultants.reduce((s, c) => s + c.activeCount, 0) / consultants.length).toFixed(1) : '0' })}
                </span>
              </div>
            )}
          </div>

          {/* Recent webhooks */}
          <div className="glass-card">
            <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
              <h2 className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('recentWebhooks')}</h2>
            </div>

            {recentWebhooks.length === 0 ? (
              <div className="px-5 py-8 text-center text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('noWebhooks')}</div>
            ) : (
              <div>
                {recentWebhooks.map((evt, i) => (
                  <div key={evt.id} className="px-5 py-3.5" style={{ borderBottom: i < recentWebhooks.length - 1 ? '1px solid var(--aurora-border)' : 'none' }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium truncate" style={{ color: 'var(--aurora-text)' }}>
                          {evt.customer?.name ?? t('unknownCustomer')}
                        </p>
                        <p className="text-[15px] mt-0.5 truncate" style={{ fontFamily: 'var(--font-mono)', color: 'var(--aurora-text-muted)' }}>{evt.eventType}</p>
                      </div>
                      <span className="shrink-0 text-[15px] px-2 py-0.5 rounded-full font-medium" style={{
                        background: evt.status === 'PROCESSED' ? 'var(--aurora-emerald-glow)' : 'var(--aurora-rose-glow)',
                        color: evt.status === 'PROCESSED' ? 'var(--aurora-emerald)' : 'var(--aurora-rose)',
                        border: `1px solid ${evt.status === 'PROCESSED' ? 'rgba(52,211,153,0.2)' : 'rgba(251,113,133,0.2)'}`,
                      }}>
                        {evt.status === 'PROCESSED' ? t('webhookProcessed') : t('webhookFailed')}
                      </span>
                    </div>
                    <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-muted)' }}>
                      {new Date(evt.processedAt).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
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

  // Consultant view
  const [t, { myCustomers, myActiveLogs }] = await Promise.all([tPromise, getConsultantStats(user.id)])

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('consultantTitle')}</h1>
          <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('consultantSubtitle', { name: user.name ?? user.email })}</p>
        </div>
        <DashboardPoller />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <StatCard label={t('myCustomers')} value={myCustomers} color="var(--aurora-primary-light)" href="/dashboard/customers" />
        <StatCard label={t('myTodayLogs')} value={myActiveLogs} color="var(--aurora-emerald)" />
      </div>

      <div className="glass-card p-5">
        <p className="text-[15px] font-medium mb-3" style={{ color: 'var(--aurora-text)' }}>{t('quickNav')}</p>
        <div className="flex gap-3">
          <Link
            href="/dashboard/customers"
            className="text-[15px] px-4 py-2 rounded-lg transition-colors font-medium"
            style={{ background: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)', border: '1px solid rgba(129,140,248,0.2)' }}
          >
            {t('goToCustomers')}
          </Link>
        </div>
      </div>
    </div>
  )
}
