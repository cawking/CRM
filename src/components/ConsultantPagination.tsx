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
          className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
        >
          {t('prevPage')}
        </Link>
      ) : (
        <span className="text-sm px-3 py-1.5 rounded-lg border border-gray-100 text-gray-300 cursor-not-allowed">
          {t('prevPage')}
        </span>
      )}

      <span className="text-sm text-gray-500 tabular-nums">
        {t('pageInfo', { page, totalPages })}
      </span>

      {page < totalPages ? (
        <Link
          href={`?page=${page + 1}`}
          className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
        >
          {t('nextPage')}
        </Link>
      ) : (
        <span className="text-sm px-3 py-1.5 rounded-lg border border-gray-100 text-gray-300 cursor-not-allowed">
          {t('nextPage')}
        </span>
      )}
    </div>
  )
}
