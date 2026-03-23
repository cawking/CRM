import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import DynamicAddCustomerModal from '@/components/DynamicAddCustomerModal'
import CustomerTable from '@/components/CustomerTable'
import CustomerSearchFilter from '@/components/CustomerSearchFilter'
import CustomerStatCards from '@/components/CustomerStatCards'
import {
  getCachedSession,
  getCachedTranslations,
  getCachedCustomerCount,
} from '@/lib/cache'

type SearchParams = { status?: string; page?: string; q?: string; callStatus?: string; callStatusGroup?: string; seminarPaid?: string; consultAvailDate?: string; consultAvailTime?: string }

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  // Vercel Best Practice: async-parallel + React.cache() - 캐싱과 병렬 처리 결합
  const sessionPromise = getCachedSession()
  const paramsPromise = searchParams
  const tPromise = getCachedTranslations('customers')
  const tDPromise = getCachedTranslations('customerDetail')

  // 파라미터 먼저 resolve (where 조건 구성에 필요)
  const resolvedParams = await paramsPromise
  const status = resolvedParams.status
  const callStatus = resolvedParams.callStatus
  const callStatusGroup = resolvedParams.callStatusGroup
  const seminarPaid = resolvedParams.seminarPaid
  const consultAvailDate = resolvedParams.consultAvailDate
  const consultAvailTime = resolvedParams.consultAvailTime
  const q = resolvedParams.q?.trim()
  const page = parseInt(resolvedParams.page ?? '1', 10)
  const limit = 50

  // callStatus 필터 조건 (단일 값 또는 그룹)
  const callStatusFilter =
    callStatus === '__none__' ? { callStatus: null }
    : callStatus ? { callStatus }
    : callStatusGroup === 'recall_absent' ? { callStatus: { in: ['재통화', '부재'] } }
    : callStatusGroup === 'reject_dca' ? { callStatus: { in: ['거절', 'DCA/결번'] } }
    : {}

  // where 조건 구성
  const where: any = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...callStatusFilter,
    ...(seminarPaid === 'true' ? { seminarPaid: true } : seminarPaid === 'false' ? { seminarPaid: false } : {}),
    ...(consultAvailDate ? { consultAvailDate: { contains: consultAvailDate, mode: 'insensitive' } } : {}),
    ...(consultAvailTime ? { consultAvailTime: { contains: consultAvailTime, mode: 'insensitive' } } : {}),
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { consultMemo: { contains: q, mode: 'insensitive' } },
      { adminMemo: { contains: q, mode: 'insensitive' } },
      { discordNickname: { contains: q, mode: 'insensitive' } },
      { cafeNickname: { contains: q, mode: 'insensitive' } },
      { linkcellId: { contains: q, mode: 'insensitive' } },
      { note: { contains: q, mode: 'insensitive' } },
      { remarks: { contains: q, mode: 'insensitive' } },
      { currentConcern: { contains: q, mode: 'insensitive' } },
      { acquisitionChannel: { contains: q, mode: 'insensitive' } },
    ]
  }

  // 세션을 기다려서 role 확인
  const session = await sessionPromise
  const user = session?.user as any

  if (user?.role === 'CONSULTANT') {
    where.assignments = { some: { consultantId: user.id, activeTo: null } }
  }

  // 통계용 기본 조건 (필터 미적용, role만 적용)
  const baseWhere: any = { deletedAt: null }
  if (user?.role === 'CONSULTANT') {
    baseWhere.assignments = { some: { consultantId: user.id, activeTo: null } }
  }

  // 데이터베이스 쿼리 병렬 실행
  const customersPromise = prisma.customer.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      assignments: {
        where: { activeTo: null },
        include: { consultant: { select: { name: true } } },
        take: 1
      }
    },
  })
  // React.cache()를 사용하여 중복 카운트 쿼리 방지
  const totalPromise = getCachedCustomerCount(where)

  // 모든 Promise를 병렬로 기다림 (통계 쿼리 포함)
  const [t, tD, customers, total,
    statTotal, statSeminarPaid, statPending, statRecallAbsent, statSuccess, statRejectDca, statIncentive
  ] = await Promise.all([
    tPromise,
    tDPromise,
    customersPromise,
    totalPromise,
    prisma.customer.count({ where: baseWhere }),
    prisma.customer.count({ where: { ...baseWhere, seminarPaid: true } }),
    prisma.customer.count({ where: { ...baseWhere, callStatus: null } }),
    prisma.customer.count({ where: { ...baseWhere, callStatus: { in: ['재통화', '부재'] } } }),
    prisma.customer.count({ where: { ...baseWhere, callStatus: '성공(3분 이상)' } }),
    prisma.customer.count({ where: { ...baseWhere, callStatus: { in: ['거절', 'DCA/결번'] } } }),
    prisma.settlement.aggregate({
      where: user?.role === 'ADMIN'
        ? { status: 'PENDING' }
        : { consultantId: user?.id, status: 'PENDING' },
      _sum: { amount: true },
    }),
  ])

  const totalPages = Math.ceil(total / limit)
  const isAdmin = user?.role === 'ADMIN'
  const incentiveAmount = statIncentive._sum.amount ?? 0

  const statusTabs = [
    { label: t('status.all'), value: undefined },
    { label: t('status.PENDING'), value: 'PENDING' },
    { label: t('status.ACTIVE'), value: 'ACTIVE' },
    { label: t('status.UNASSIGNED'), value: 'UNASSIGNED', adminOnly: true },
    { label: t('status.CLOSED'), value: 'CLOSED' },
  ]

  function buildTabHref(tabValue: string | undefined) {
    const params = new URLSearchParams()
    if (tabValue) params.set('status', tabValue)
    if (q) params.set('q', q)
    if (callStatus) params.set('callStatus', callStatus)
    const qs = params.toString()
    return qs ? `/dashboard/customers?${qs}` : '/dashboard/customers'
  }

  const tableTranslations = {
    colDate: t('table.createdAt'), colName: t('table.name'), colPhone: t('table.phone'),
    colSeminarPaid: t('table.seminarPaid'), colCallStatus: t('table.callStatus'),
    colSeminarDate: t('table.seminarDate'), colConfirmed: t('table.attendanceConfirmed'),
    colConsultant: t('table.consultant'), colAdminMemo: t('table.adminMemo'),
    noCustomers: t('noCustomers'), paid: t('table.paid'), unpaid: t('table.unpaid'),
    confirmed: t('table.confirmed'), badgeMissing: t('table.badgeMissing'), badgeAd: t('table.badgeAd'),
  }

  const detailTranslations: Record<string, string> = {
    save: tD('save'), saving: tD('saving'), saveSuccess: tD('saveSuccess'), saveFailed: tD('saveFailed'),
    tabBasic: tD('tabs.basic'), tabConsultation: tD('tabs.consultation'), tabPreparation: tD('tabs.preparation'),
    tabSpecial: tD('tabs.special'), tabNote: tD('tabs.note'), tabHistory: tD('tabs.history'),
    fieldCustomerId: tD('fields.customerId'), fieldConsultant: tD('fields.consultant'), fieldVersion: tD('fields.version'),
    fieldName: tD('fields.name'), fieldPhone: tD('fields.phone'),
    fieldSeminarPaid: tD('fields.seminarPaid'), fieldPaid: tD('fields.paid'), fieldUnpaid: tD('fields.unpaid'),
    fieldCallStatus: tD('fields.callStatus'), fieldSeminarDate: tD('fields.seminarDate'),
    fieldTradingItem: tD('fields.tradingItem'), fieldFuturesExperience: tD('fields.futuresExperience'),
    fieldSeed: tD('fields.seed'), fieldInvestmentStyle: tD('fields.investmentStyle'),
    fieldCurrentConcern: tD('fields.currentConcern'), fieldInvestmentIndicator: tD('fields.investmentIndicator'),
    fieldAge: tD('fields.age'), fieldConsultAvailDate: tD('fields.consultAvailDate'),
    fieldConsultAvailTime: tD('fields.consultAvailTime'), fieldConsultAvailSlot: tD('fields.consultAvailSlot'),
    fieldAcquisitionChannel: tD('fields.acquisitionChannel'), fieldConsultNote: tD('fields.consultNote'),
    fieldConsultMemo: tD('fields.consultMemo'), fieldAttendanceConfirmed: tD('fields.attendanceConfirmed'),
    fieldExchangeEmail: tD('fields.exchangeEmail'), fieldLinkcellId: tD('fields.linkcellId'),
    fieldDiscordNickname: tD('fields.discordNickname'), fieldCafeNickname: tD('fields.cafeNickname'),
    fieldAdminMemo: tD('fields.adminMemo'), fieldAdminMemoLabel: tD('fields.adminMemoLabel'),
    fieldSuggestion: tD('fields.suggestion'), fieldExchangeJoined: tD('fields.exchangeJoined'),
    fieldDepositStatus: tD('fields.depositStatus'), fieldLectureAccess: tD('fields.lectureAccess'),
    fieldAlumniJoined: tD('fields.alumniJoined'), fieldClubAssigned: tD('fields.clubAssigned'),
    fieldDiscordAuthorized: tD('fields.discordAuthorized'), fieldCafeUpgraded: tD('fields.cafeUpgraded'),
    fieldMarketingConsent: tD('fields.marketingConsent'), fieldUtmSource: tD('fields.utmSource'),
    fieldNote: tD('fields.note'), fieldRemarks: tD('fields.remarks'), fieldEmail: tD('fields.email'),
    fieldMembershipStatus: tD('fields.membershipStatus'), fieldMembershipStartDate: tD('fields.membershipStartDate'),
    fieldMembershipExpireDate: tD('fields.membershipExpireDate'), fieldOtherLabel: tD('fields.otherLabel'),
    adminOnly: tD('adminOnly'), adminOnlyField: tD('adminOnlyField'), selectPlaceholder: tD('selectPlaceholder'),
    logPlaceholder: tD('logPlaceholder'), logSaving: tD('logSaving'), logAdd: tD('logAdd'),
    noHistory: tD('noHistory'), noHistoryHint: tD('noHistoryHint'),
    noChanges: tD('noChanges'), confirmTitle: tD('confirmTitle'), confirmDesc: tD('confirmDesc'),
    confirmSave: tD('confirmSave'), confirmCancel: tD('confirmCancel'),
  }

  const filterTranslations = {
    searchPlaceholder: t('filter.searchPlaceholder'), search: t('filter.search'),
    reset: t('filter.reset'), csvExport: t('filter.csvExport'),
    callStatusLabel: t('filter.callStatusLabel'), all: t('status.all'), noCall: t('filter.noCall'),
    availDateLabel: t('filter.availDateLabel'), availTimeLabel: t('filter.availTimeLabel'),
    weekday: t('filter.weekday'), weekend: t('filter.weekend'),
    timeAll: t('filter.timeAll'), timeMorning1: t('filter.timeMorning1'),
    timeMorning2: t('filter.timeMorning2'), timeAfternoon: t('filter.timeAfternoon'),
    timeOther: t('filter.timeOther'),
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 border-b pb-4" style={{ borderColor: 'var(--aurora-border)' }}>
        <div className="flex items-center gap-6">
          <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)', minWidth: 'fit-content' }}>{t('title')}</h1>
          {/* Status tabs */}
          <div className="flex flex-wrap gap-2 pb-1" role="tablist">
            {statusTabs.map((tab) => {
              if (tab.adminOnly && !isAdmin) return null
              const isActive = status === tab.value || (tab.value === undefined && !status)
              return (
                <Link
                  key={tab.label}
                  href={buildTabHref(tab.value)}
                  className="px-4 py-1.5 text-sm font-bold rounded-lg transition-all whitespace-nowrap"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${tab.label} 상태 필터`}
                  style={{
                    background: isActive ? 'var(--aurora-primary-light)' : 'var(--aurora-surface-3)',
                    color: isActive ? '#fff' : 'var(--aurora-text-secondary)',
                    border: '1px solid var(--aurora-border)',
                    boxShadow: isActive ? '0 4px 10px rgba(99,102,241,0.3)' : 'none',
                  }}
                >
                  {tab.label}
                </Link>
              )
            })}
          </div>
        </div>
        
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          {isAdmin && <DynamicAddCustomerModal />}
        </div>
      </div>

      <CustomerStatCards
        statTotal={statTotal}
        statSeminarPaid={statSeminarPaid}
        statPending={statPending}
        statRecallAbsent={statRecallAbsent}
        statSuccess={statSuccess}
        statRejectDca={statRejectDca}
        incentiveAmount={incentiveAmount}
        isAdmin={isAdmin}
      />

      <CustomerSearchFilter translations={filterTranslations} total={total} />

      <CustomerTable
        customers={customers as any}
        isAdmin={isAdmin}
        translations={tableTranslations}
        detailTranslations={detailTranslations}
      />

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {page > 1 && (
            <Link
              href={`/dashboard/customers?page=${page - 1}${status ? `&status=${status}` : ''}${q ? `&q=${q}` : ''}${callStatus ? `&callStatus=${callStatus}` : ''}`}
              className="text-sm px-3 py-1.5 rounded-lg transition-colors"
              aria-label={`${t('prevPage')} - ${page - 1} 페이지로 이동`}
              style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
            >
              ← {t('prevPage')}
            </Link>
          )}
          <span className="text-sm self-center" aria-current="page" style={{ color: 'var(--aurora-text-muted)' }}>{page} / {totalPages}</span>
          {page < totalPages && (
            <Link
              href={`/dashboard/customers?page=${page + 1}${status ? `&status=${status}` : ''}${q ? `&q=${q}` : ''}${callStatus ? `&callStatus=${callStatus}` : ''}`}
              className="text-sm px-3 py-1.5 rounded-lg transition-colors"
              aria-label={`${t('nextPage')} - ${page + 1} 페이지로 이동`}
              style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
            >
              {t('nextPage')} →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
