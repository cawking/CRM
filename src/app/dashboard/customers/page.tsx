import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import AddCustomerModal from '@/components/AddCustomerModal'
import CustomerTable from '@/components/CustomerTable'
import CustomerSearchFilter from '@/components/CustomerSearchFilter'

type SearchParams = { status?: string; page?: string; q?: string; callStatus?: string }

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  // async-parallel: session과 번역을 먼저 시작, searchParams 해석 후 쿼리와 병렬 실행
  const sessionPromise = getServerSession(authOptions)
  const tPromise = getTranslations('customers')
  const resolvedParams = await searchParams
  const status = resolvedParams.status
  const callStatus = resolvedParams.callStatus
  const q = resolvedParams.q?.trim()
  const page = parseInt(resolvedParams.page ?? '1', 10)
  const limit = 50
  const session = await sessionPromise
  const user = session?.user as any

  const where: any = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(callStatus === '__none__'
      ? { callStatus: null }
      : callStatus ? { callStatus } : {}),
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

  if (user?.role === 'CONSULTANT') {
    where.assignments = {
      some: { consultantId: user.id, activeTo: null },
    }
  }

  const [t, customers, total] = await Promise.all([
    tPromise,
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        assignments: {
          where: { activeTo: null },
          include: { consultant: { select: { name: true } } },
          take: 1,
        },
      },
    }),
    prisma.customer.count({ where }),
  ])

  const totalPages = Math.ceil(total / limit)
  const isAdmin = user?.role === 'ADMIN'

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
    colDate: t('table.createdAt'),
    colName: t('table.name'),
    colPhone: t('table.phone'),
    colSeminarPaid: t('table.seminarPaid'),
    colCallStatus: t('table.callStatus'),
    colSeminarDate: t('table.seminarDate'),
    colConfirmed: t('table.attendanceConfirmed'),
    colConsultant: t('table.consultant'),
    colAdminMemo: t('table.adminMemo'),
    noCustomers: t('noCustomers'),
    paid: t('table.paid'),
    unpaid: t('table.unpaid'),
    confirmed: t('table.confirmed'),
  }

  const filterTranslations = {
    searchPlaceholder: t('filter.searchPlaceholder'),
    search: t('filter.search'),
    reset: t('filter.reset'),
    csvExport: t('filter.csvExport'),
    callStatusLabel: t('filter.callStatusLabel'),
    all: t('status.all'),
    noCall: t('filter.noCall'),
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{t('total', { count: total })}</span>
          {isAdmin && <AddCustomerModal />}
        </div>
      </div>

      <div className="flex gap-2 mb-4 border-b border-gray-200">
        {statusTabs.map((tab) => {
          if (tab.adminOnly && !isAdmin) return null
          const isActive = status === tab.value || (tab.value === undefined && !status)
          return (
            <Link
              key={tab.label}
              href={buildTabHref(tab.value)}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${isActive
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>

      <CustomerSearchFilter translations={filterTranslations} />

      <CustomerTable
        customers={customers as any}
        isAdmin={isAdmin}
        translations={tableTranslations}
      />

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {page > 1 && (
            <Link
              href={`/dashboard/customers?page=${page - 1}${status ? `&status=${status}` : ''}${q ? `&q=${q}` : ''}${callStatus ? `&callStatus=${callStatus}` : ''}`}
              className="text-sm px-3 py-1.5 border rounded-lg hover:bg-gray-50"
            >
              ← {t('prevPage')}
            </Link>
          )}
          <span className="text-sm text-gray-500 self-center">{page} / {totalPages}</span>
          {page < totalPages && (
            <Link
              href={`/dashboard/customers?page=${page + 1}${status ? `&status=${status}` : ''}${q ? `&q=${q}` : ''}${callStatus ? `&callStatus=${callStatus}` : ''}`}
              className="text-sm px-3 py-1.5 border rounded-lg hover:bg-gray-50"
            >
              {t('nextPage')} →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
