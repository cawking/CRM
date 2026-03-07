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
  const session = await getServerSession(authOptions)
  const user = session?.user as any

  if (user?.role !== 'ADMIN') notFound()

  const t = await getTranslations('consultants')
  const resolvedParams = await searchParams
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
          <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          <p className="text-sm text-gray-500 mt-1">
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
          placeholder={t('searchPlaceholder' as any) ?? '조교명 또는 이메일 검색…'}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 font-medium"
        >
          {t('searchButton' as any) ?? '검색'}
        </button>
        {q && (
          <a
            href="/dashboard/consultants"
            className="border border-gray-300 text-gray-600 text-sm px-3 py-2 rounded-lg hover:bg-gray-50"
          >
            {t('resetButton' as any) ?? '초기화'}
          </a>
        )}
      </form>

      <ConsultantList initialConsultants={consultants as any} />
      <ConsultantPagination page={page} totalPages={totalPages} />
    </div>
  )
}
