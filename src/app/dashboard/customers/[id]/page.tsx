import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound, redirect } from 'next/navigation'
import DeleteCustomerButton from '@/components/DeleteCustomerButton'
import CustomerStatusSelect from '@/components/CustomerStatusSelect'
import CustomerDetailTabs from '@/components/CustomerDetailTabs'
import ConsultationForm from '@/components/ConsultationForm'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100/10 text-yellow-400',
  ACTIVE: 'bg-green-100/10 text-green-400',
  UNASSIGNED: 'bg-red-100/10 text-red-400',
  CLOSED: 'bg-gray-100/10 text-gray-400',
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const { id: customerId } = await params
  const user = session.user as any
  const isAdmin = user.role === 'ADMIN'

  if (!isAdmin) {
    const assignment = await prisma.assignment.findFirst({
      where: { customerId, consultantId: user.id, activeTo: null },
    })
    if (!assignment) notFound()
  }

  // async-parallel: 번역 2개 + 고객 조회를 병렬 실행
  const [t, tD, customer] = await Promise.all([
    getTranslations('customers'),
    getTranslations('customerDetail'),
    prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        assignments: {
          where: { activeTo: null },
          include: { consultant: { select: { name: true, email: true } } },
          take: 1,
        },
        consultationLogs: {
          orderBy: { createdAt: 'desc' },
          include: { author: { select: { name: true, role: true } } },
        },
      },
    }),
  ])

  if (!customer || customer.deletedAt) notFound()

  const activeAssignment = customer.assignments[0]
  const statusColor = STATUS_COLORS[customer.status] ?? 'bg-gray-100/10 text-gray-400'
  const statusLabel = t(`status.${customer.status}` as any) ?? customer.status

  // Serialize customer for client component
  const customerData: Record<string, any> = {
    ...customer,
    _consultantName: activeAssignment?.consultant?.name ?? '-',
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt?.toISOString() ?? null,
    seminarDate: customer.seminarDate?.toISOString() ?? null,
    deletedAt: null,
    assignments: undefined,
    consultationLogs: undefined,
  }

  const logs = customer.consultationLogs.map((log) => ({
    id: log.id,
    content: log.content,
    logType: (log as any).logType ?? null,
    createdAt: log.createdAt.toISOString(),
    author: log.author,
    source: log.source,
  }))

  const translations: Record<string, string> = {
    // Save buttons
    save: tD('save'),
    saving: tD('saving'),
    saveSuccess: tD('saveSuccess'),
    saveFailed: tD('saveFailed'),
    // Tab names
    tabBasic: tD('tabs.basic'),
    tabConsultation: tD('tabs.consultation'),
    tabPreparation: tD('tabs.preparation'),
    tabSpecial: tD('tabs.special'),
    tabNote: tD('tabs.note'),
    tabHistory: tD('tabs.history'),
    // Field labels - basic
    fieldCustomerId: tD('fields.customerId'),
    fieldConsultant: tD('fields.consultant'),
    fieldVersion: tD('fields.version'),
    fieldName: tD('fields.name'),
    fieldPhone: tD('fields.phone'),
    fieldSeminarPaid: tD('fields.seminarPaid'),
    fieldPaid: tD('fields.paid'),
    fieldUnpaid: tD('fields.unpaid'),
    // Field labels - consultation
    fieldCallStatus: tD('fields.callStatus'),
    fieldSeminarDate: tD('fields.seminarDate'),
    fieldTradingItem: tD('fields.tradingItem'),
    fieldFuturesExperience: tD('fields.futuresExperience'),
    fieldSeed: tD('fields.seed'),
    fieldInvestmentStyle: tD('fields.investmentStyle'),
    fieldCurrentConcern: tD('fields.currentConcern'),
    fieldInvestmentIndicator: tD('fields.investmentIndicator'),
    fieldAge: tD('fields.age'),
    fieldConsultAvailDate: tD('fields.consultAvailDate'),
    fieldConsultAvailTime: tD('fields.consultAvailTime'),
    fieldConsultAvailSlot: tD('fields.consultAvailSlot'),
    fieldAcquisitionChannel: tD('fields.acquisitionChannel'),
    fieldConsultNote: tD('fields.consultNote'),
    fieldConsultMemo: tD('fields.consultMemo'),
    // Field labels - preparation
    fieldAttendanceConfirmed: tD('fields.attendanceConfirmed'),
    fieldExchangeEmail: tD('fields.exchangeEmail'),
    fieldLinkcellId: tD('fields.linkcellId'),
    fieldDiscordNickname: tD('fields.discordNickname'),
    fieldCafeNickname: tD('fields.cafeNickname'),
    // Field labels - special
    fieldAdminMemo: tD('fields.adminMemo'),
    fieldAdminMemoLabel: tD('fields.adminMemoLabel'),
    fieldSuggestion: tD('fields.suggestion'),
    // Field labels - note
    fieldExchangeJoined: tD('fields.exchangeJoined'),
    fieldDepositStatus: tD('fields.depositStatus'),
    fieldLectureAccess: tD('fields.lectureAccess'),
    fieldAlumniJoined: tD('fields.alumniJoined'),
    fieldClubAssigned: tD('fields.clubAssigned'),
    fieldDiscordAuthorized: tD('fields.discordAuthorized'),
    fieldCafeUpgraded: tD('fields.cafeUpgraded'),
    fieldMarketingConsent: tD('fields.marketingConsent'),
    fieldUtmSource: tD('fields.utmSource'),
    fieldNote: tD('fields.note'),
    fieldRemarks: tD('fields.remarks'),
    fieldEmail: tD('fields.email'),
    // UI strings
    adminOnly: tD('adminOnly'),
    adminOnlyField: tD('adminOnlyField'),
    selectPlaceholder: tD('selectPlaceholder'),
    logPlaceholder: tD('logPlaceholder'),
    logSaving: tD('logSaving'),
    logAdd: tD('logAdd'),
    noHistory: tD('noHistory'),
    noHistoryHint: tD('noHistoryHint'),
    // Confirm dialog
    noChanges: tD('noChanges'),
    confirmTitle: tD('confirmTitle'),
    confirmDesc: tD('confirmDesc'),
    confirmSave: tD('confirmSave'),
    confirmCancel: tD('confirmCancel'),
  }

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/dashboard/customers"
        className="text-[15px] mb-4 inline-block transition-colors"
        style={{ color: 'var(--aurora-text-secondary)' }}
      >
        {t('backToList')}
      </Link>

      {/* 헤더 카드 */}
      <div className="glass-card rounded-xl p-6 mb-6" style={{ border: '1px solid var(--aurora-border)' }}>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--aurora-text)' }}>{customer.name}</h1>
            <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{customer.phone ?? '-'}</p>
            <p className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{customer.email ?? '-'}</p>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin ? (
              <CustomerStatusSelect customerId={customerId} currentStatus={customer.status} />
            ) : (
              <span className={`text-[15px] font-medium px-2.5 py-1 rounded-full ${statusColor}`}>
                {statusLabel}
              </span>
            )}
            {isAdmin && <DeleteCustomerButton customerId={customerId} />}
          </div>
        </div>

        {activeAssignment && (
          <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--aurora-border)' }}>
            <p className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>
              {t('assignedTo')}: <span className="font-medium" style={{ color: 'var(--aurora-text)' }}>{activeAssignment.consultant?.name}</span>
            </p>
          </div>
        )}
      </div>

      {/* 5탭 구조 */}
      <CustomerDetailTabs
        customer={customerData}
        customerId={customerId}
        isAdmin={isAdmin}
        t={translations}
      />

      {/* 상담 기록 섹션 */}
      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--aurora-text)' }}>{t('consultationLogs')}</h2>
        <ConsultationForm customerId={customerId} />
        <div className="mt-4 space-y-3">
          {logs.length === 0 ? (
            <p className="text-center py-8 text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('noLogs')}</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="timeline-entry glass-card rounded-xl p-4" style={{ border: '1px solid var(--aurora-border)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {(log as any).logType && (
                      <span className="text-[15px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--aurora-surface-3)', color: 'var(--aurora-text-secondary)' }}>
                        {(log as any).logType}
                      </span>
                    )}
                    {log.source === 'SYSTEM' && (
                      <span className="text-[15px] px-2 py-0.5 rounded-full" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--aurora-primary-light)' }}>
                        {t('systemBadge')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {log.author && (
                      <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{log.author.name}</span>
                    )}
                    <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>
                      {new Date(log.createdAt).toLocaleString('ko-KR')}
                    </span>
                  </div>
                </div>
                <p className="text-[15px] whitespace-pre-wrap" style={{ color: 'var(--aurora-text)' }}>{log.content}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
