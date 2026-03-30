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
        <h1 className="text-2xl font-bold tracking-tight gradient-text" style={{ fontFamily: 'var(--font-display)' }}>{t('title')}</h1>
        <p className="text-[15px] mt-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('totalItems', { count: total })}</p>
      </div>

      {serializedLogs.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--aurora-text-muted)' }}>
          <p className="text-lg">&mdash;</p>
        </div>
      ) : (
        <AuditLogList logs={serializedLogs} />
      )}

      {totalPages > 1 && (
        <div className="glass-card px-4 py-3 rounded-xl mt-4 flex items-center justify-between" style={{ border: '1px solid var(--aurora-border)' }}>
          <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{page} / {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <a href={`?page=${page - 1}`} aria-label={`${t('prevPage')} - ${page - 1}페이지`} className="text-[15px] px-3 py-1.5 rounded-lg transition-colors" style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}>{t('prevPage')}</a>
            )}
            {page < totalPages && (
              <a href={`?page=${page + 1}`} aria-label={`${t('nextPage')} - ${page + 1}페이지`} className="text-[15px] px-3 py-1.5 rounded-lg transition-colors" style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}>{t('nextPage')}</a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
