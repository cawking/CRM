import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import AuditLogList from '@/components/AuditLogList'
import { getTranslations } from 'next-intl/server'

const PAGE_SIZE = 20

type SearchParams = Promise<{ page?: string }>

export default async function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getServerSession(authOptions)
  const user = session?.user as any
  if (user?.role !== 'ADMIN') notFound()

  // async-parallel: 독립적인 작업을 병렬 실행
  const [t, { page: pageParam }, total] = await Promise.all([
    getTranslations('audit'),
    searchParams,
    prisma.auditLog.count(),
  ])
  const rawPage = parseInt(pageParam ?? '1', 10)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(Math.max(1, isNaN(rawPage) ? 1 : rawPage), totalPages)

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: {
      actor: { select: { id: true, name: true, email: true } },
    },
  })

  const serializedLogs = logs.map((log) => ({
    id: log.id,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    meta: log.meta as Record<string, any> | null,
    createdAt: log.createdAt.toISOString(),
    actor: log.actor,
  }))

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('totalItems', { count: total })}</p>
      </div>

      {serializedLogs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">—</p>
        </div>
      ) : (
        <AuditLogList logs={serializedLogs} />
      )}

      {totalPages > 1 && (
        <div className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl mt-4 flex items-center justify-between">
          <span className="text-xs text-gray-500">{page} / {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <a href={`?page=${page - 1}`} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-white transition-colors">{t('prevPage')}</a>
            )}
            {page < totalPages && (
              <a href={`?page=${page + 1}`} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-white transition-colors">{t('nextPage')}</a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
