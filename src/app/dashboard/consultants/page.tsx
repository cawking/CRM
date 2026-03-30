import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ConsultantList from '@/components/ConsultantList'
import ConsultantPagination from '@/components/ConsultantPagination'
import { getTranslations } from 'next-intl/server'

const PAGE_SIZE = 12

type SearchParams = { page?: string; q?: string }

export default async function ConsultantsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const [session, resolvedParams, t, tD] = await Promise.all([
    getServerSession(authOptions),
    searchParams,
    getTranslations('consultants'),
    getTranslations('customerDetail'),
  ])
  const user = session?.user as any

  if (user?.role !== 'ADMIN') notFound()

  const q = resolvedParams.q?.trim() || undefined
  const rawPage = parseInt(resolvedParams.page ?? '1', 10)

  const where: any = { role: 'CONSULTANT' }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
    ]
  }

  const [totalCount, activeCount, assignableCount, filteredCount] = await Promise.all([
    prisma.user.count({ where: { role: 'CONSULTANT' } }),
    prisma.user.count({ where: { role: 'CONSULTANT', isActive: true } }),
    prisma.user.count({ where: { role: 'CONSULTANT', isAssignable: true } }),
    prisma.user.count({ where }),
  ])

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE))
  const page = Math.min(Math.max(1, isNaN(rawPage) ? 1 : rawPage), totalPages)

  const consultants = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      bankName: true,
      bankAccount: true,
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
      createdAt: true,
      _count: {
        select: {
          assignments: { where: { activeTo: null } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
          <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>
            {t('subtitle', { total: totalCount, active: activeCount, assignable: assignableCount })}
          </p>
        </div>
      </div>

      {/* 검색 */}
      <form className="mb-4 flex gap-2">
        <input
          name="q"
          type="text"
          defaultValue={q ?? ''}
          aria-label={t('searchPlaceholder' as any) ?? '조교명 또는 이메일 검색'}
          placeholder={t('searchPlaceholder' as any) ?? '조교명 또는 이메일 검색...'}
          className="flex-1 rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
        />
        <button
          type="submit"
          className="text-[15px] px-4 py-2 rounded-lg font-medium"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {t('searchButton' as any) ?? '검색'}
        </button>
        {q && (
          <a
            href="/dashboard/consultants"
            className="text-[15px] px-3 py-2 rounded-lg transition-colors"
            style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
          >
            {t('resetButton' as any) ?? '초기화'}
          </a>
        )}
      </form>

      <ConsultantList initialConsultants={consultants as any} detailTranslations={{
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
      }} />
      <ConsultantPagination page={page} totalPages={totalPages} />
    </div>
  )
}
