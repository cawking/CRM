'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface PaginationProps {
  page: number
  totalPages: number
  total: number
}

export default function Pagination({ page, totalPages, total }: PaginationProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  if (totalPages <= 1) return null

  function goTo(newPage: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(newPage))
    router.push(`${pathname}?${params.toString()}`)
  }

  const pageNumbers: number[] = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pageNumbers.push(i)

  return (
    <div className="flex items-center justify-between mt-4 px-2">
      <span className="text-xs text-gray-400">
        총 {total}건 (페이지 {page}/{totalPages})
      </span>
      <div className="flex gap-1">
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className="px-3 py-1 text-xs rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          이전
        </button>
        {pageNumbers.map((n) => (
          <button
            key={n}
            onClick={() => goTo(n)}
            className={`px-3 py-1 text-xs rounded ${
              n === page ? 'bg-indigo-600 text-white' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
          className="px-3 py-1 text-xs rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          다음
        </button>
      </div>
    </div>
  )
}
