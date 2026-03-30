import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export default async function ConsultantPagination({
  page,
  totalPages,
}: {
  page: number
  totalPages: number
}) {
  const t = await getTranslations('consultants')

  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-3 mt-6" data-testid="consultant-pagination">
      {page > 1 ? (
        <Link
          href={`?page=${page - 1}`}
          className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
          style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
        >
          {t('prevPage')}
        </Link>
      ) : (
        <span className="text-[15px] px-3 py-1.5 rounded-lg cursor-not-allowed"
          style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-muted)', opacity: 0.5 }}>
          {t('prevPage')}
        </span>
      )}

      <span className="text-[15px] tabular-nums" style={{ color: 'var(--aurora-text-secondary)' }}>
        {t('pageInfo', { page, totalPages })}
      </span>

      {page < totalPages ? (
        <Link
          href={`?page=${page + 1}`}
          className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
          style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-secondary)' }}
        >
          {t('nextPage')}
        </Link>
      ) : (
        <span className="text-[15px] px-3 py-1.5 rounded-lg cursor-not-allowed"
          style={{ border: '1px solid var(--aurora-border)', color: 'var(--aurora-text-muted)', opacity: 0.5 }}>
          {t('nextPage')}
        </span>
      )}
    </div>
  )
}
