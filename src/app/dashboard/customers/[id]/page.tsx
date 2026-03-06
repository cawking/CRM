import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound, redirect } from 'next/navigation'
import DeleteCustomerButton from '@/components/DeleteCustomerButton'
import CustomerStatusSelect from '@/components/CustomerStatusSelect'
import CustomerDetailTabs from '@/components/CustomerDetailTabs'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACTIVE: 'bg-green-100 text-green-700',
  UNASSIGNED: 'bg-red-100 text-red-700',
  CLOSED: 'bg-gray-100 text-gray-600',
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
  const t = await getTranslations('customers')
  const tD = await getTranslations('customerDetail')

  if (!isAdmin) {
    const assignment = await prisma.assignment.findFirst({
      where: { customerId, consultantId: user.id, activeTo: null },
    })
    if (!assignment) notFound()
  }

  const customer = await prisma.customer.findUnique({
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
  })

  if (!customer || customer.deletedAt) notFound()

  const activeAssignment = customer.assignments[0]
  const statusColor = STATUS_COLORS[customer.status] ?? 'bg-gray-100 text-gray-600'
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
        className="text-sm text-gray-500 hover:text-gray-900 mb-4 inline-block"
      >
        {t('backToList')}
      </Link>

      {/* 헤더 카드 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{customer.name}</h1>
            <p className="text-gray-500 text-sm mt-1">{customer.phone ?? '-'}</p>
            <p className="text-gray-400 text-sm">{customer.email ?? '-'}</p>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin ? (
              <CustomerStatusSelect customerId={customerId} currentStatus={customer.status} />
            ) : (
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColor}`}>
                {statusLabel}
              </span>
            )}
            {isAdmin && <DeleteCustomerButton customerId={customerId} />}
          </div>
        </div>

        {activeAssignment && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              {t('assignedTo')}: <span className="font-medium text-gray-700">{activeAssignment.consultant?.name}</span>
            </p>
          </div>
        )}
      </div>

      {/* 6탭 구조 */}
      <CustomerDetailTabs
        customer={customerData}
        customerId={customerId}
        isAdmin={isAdmin}
        logs={logs}
        t={translations}
      />
    </div>
  )
}
