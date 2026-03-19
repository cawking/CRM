'use client'

import { useRouter } from 'next/navigation'
import { useState, useMemo } from 'react'
// Vercel Best Practice: bundle-dynamic-imports - 큰 컴포넌트는 동적 로드
import DynamicCustomerDetailModal from '@/components/DynamicCustomerDetailModal'

type Customer = {
  id: string
  name: string
  phone: string | null
  email: string | null
  status: string
  callStatus: string | null
  seminarPaid: boolean
  seminarDate: string | null
  attendanceConfirmed: boolean
  createdAt: string
  adminMemo: string | null
  utmSource: string | null
  membershipStatus: string | null
  exchangeEmail: string | null
  discordNickname: string | null
  cafeNickname: string | null
  linkcellId: string | null
  assignments: { consultant: { name: string } | null }[]
}

type SortState = {
  column: string | null
  order: 'asc' | 'desc' | 'asc_empty'
}

function formatPhone(phone: string | null) {
  if (!phone) return '-'
  const p = phone.replace(/[^0-9]/g, '')
  if (p.length === 11) return p.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3')
  if (p.length === 10) return p.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3')
  return phone
}

function getDdayBadge(dateStr: string | null) {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000)
  if (diff < 0) return null
  if (diff === 0) return <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'var(--aurora-rose)', color: '#fff' }}>오늘!</span>
  if (diff === 1) return <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'var(--aurora-amber)', color: '#000' }}>D-1</span>
  if (diff <= 7) return <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'var(--aurora-sky)', color: '#fff' }}>D-{diff}</span>
  return null
}

const MEMBERSHIP_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  FIRST_PAYMENT: { bg: 'rgba(56, 189, 248, 0.15)', color: 'var(--aurora-sky)', label: '첫결제' },
  ACTIVE: { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)', label: '활성' },
  EXPIRED: { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', label: '만료' },
}

const CALL_STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  '성공(3분 이상)': { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' },
  '부재': { bg: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' },
  '거절': { bg: 'rgba(251, 113, 133, 0.2)', color: 'var(--aurora-rose)' },
  '재통화': { bg: 'rgba(56, 189, 248, 0.15)', color: 'var(--aurora-sky)' },
  'DCA/결번': { bg: 'rgba(129, 140, 248, 0.15)', color: 'var(--aurora-primary-light)' },
  '세미나결제': { bg: 'rgba(52, 211, 153, 0.15)', color: 'var(--aurora-emerald)' },
}

export default function CustomerTable({
  customers,
  isAdmin,
  translations: t,
  detailTranslations,
}: {
  customers: Customer[]
  isAdmin: boolean
  translations: Record<string, string>
  detailTranslations?: Record<string, string>
}) {
  const router = useRouter()
  const [sort, setSort] = useState<SortState>({ column: null, order: 'asc' })
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  const sorted = useMemo(() => {
    if (!sort.column) return customers
    const col = sort.column
    return [...customers].sort((a, b) => {
      let valA = (a as any)[col] ?? ''
      let valB = (b as any)[col] ?? ''

      // 담당조교(consultant) 정렬 처리
      if (col === 'consultant') {
        valA = a.assignments[0]?.consultant?.name ?? ''
        valB = b.assignments[0]?.consultant?.name ?? ''
      }

      if (col === 'seminarDate') {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const dateA = new Date(valA)
        const dateB = new Date(valB)
        const validA = !isNaN(dateA.getTime()) && valA !== ''
        const validB = !isNaN(dateB.getTime()) && valB !== ''

        if (sort.order === 'asc') {
          if (!validA && !validB) return 0
          if (!validA) return 1
          if (!validB) return -1
          const pastA = dateA < today
          const pastB = dateB < today
          if (!pastA && pastB) return -1
          if (pastA && !pastB) return 1
          if (!pastA && !pastB) return dateA.getTime() - dateB.getTime()
          return dateB.getTime() - dateA.getTime()
        }
        if (sort.order === 'desc') {
          if (!validA && !validB) return 0
          if (!validA) return 1
          if (!validB) return -1
          return dateA.getTime() - dateB.getTime()
        }
        const futA = validA && dateA >= today
        const futB = validB && dateB >= today
        const gA = futA ? 1 : !validA ? 2 : 3
        const gB = futB ? 1 : !validB ? 2 : 3
        if (gA !== gB) return gA - gB
        if (gA === 1) return dateA.getTime() - dateB.getTime()
        if (gA === 3) return dateB.getTime() - dateA.getTime()
        return 0
      }

      const emptyA = valA === '' || valA == null
      const emptyB = valB === '' || valB == null
      if (emptyA && emptyB) return 0
      if (emptyA) return 1
      if (emptyB) return -1

      return sort.order === 'asc' 
        ? String(valA).localeCompare(String(valB), 'ko', { sensitivity: 'base', numeric: true })
        : String(valB).localeCompare(String(valA), 'ko', { sensitivity: 'base', numeric: true })
    })
  }, [customers, sort])

  function toggleSort(column: string) {
    setSort((prev) => {
      if (prev.column !== column) return { column, order: 'asc' }
      if (column === 'seminarDate') {
        if (prev.order === 'asc') return { column, order: 'desc' }
        if (prev.order === 'desc') return { column, order: 'asc_empty' }
        return { column, order: 'asc' }
      }
      return { column, order: prev.order === 'asc' ? 'desc' : 'asc' }
    })
  }

  function sortIcon(column: string) {
    if (sort.column !== column) return ''
    if (sort.order === 'asc') return ' ▲'
    if (sort.order === 'desc') return ' ▼'
    return ' ⬍'
  }

  const columns = [
    { key: 'createdAt', label: t.colDate ?? '등록일(ID)' },
    { key: 'version', label: '버전' },
    ...(isAdmin ? [{ key: 'consultant', label: t.colConsultant ?? '담당조교' }] : []),
    { key: 'name', label: t.colName ?? '고객명' },
    { key: 'phone', label: t.colPhone ?? '연락처' },
    { key: 'seminarPaid', label: t.colSeminarPaid ?? '세미나결제' },
    { key: 'membershipStatus', label: '멤버십상태' },
    { key: 'callStatus', label: t.colCallStatus ?? '통화상태' },
    { key: 'seminarDate', label: t.colSeminarDate ?? '세미나 희망일' },
    { key: 'attendanceConfirmed', label: t.colConfirmed ?? '참석재확인' },
    ...(isAdmin ? [{ key: 'adminMemo', label: t.colAdminMemo ?? '관리자 메모' }] : []),
  ]

  if (sorted.length === 0) {
    return <div className="text-center py-16 text-lg" style={{ color: 'var(--aurora-text-muted)' }}>{t.noCustomers ?? '데이터가 없습니다.'}</div>
  }

  const getSortAriaLabel = (column: string) => {
    if (sort.column !== column) return `${column} 정렬 가능`
    if (sort.order === 'asc') return `${column} 오름차순 정렬 중`
    if (sort.order === 'desc') return `${column} 내림차순 정렬 중`
    return `${column} 빈 값 우선 정렬 중`
  }

  const getSortAriaSort = (column: string): 'none' | 'ascending' | 'descending' | undefined => {
    if (sort.column !== column) return 'none'
    if (sort.order === 'asc' || sort.order === 'asc_empty') return 'ascending'
    if (sort.order === 'desc') return 'descending'
    return 'none'
  }

  return (
    <>
    <div className="glass-card overflow-hidden">
      <div className="overflow-x-auto" style={{ maxHeight: '65vh' }} role="region" aria-label="고객 목록">
        <table className="w-full text-sm text-center" role="table" aria-label="고객 정보 테이블">
          <caption className="sr-only">
            고객 목록 테이블. 각 열 헤더를 클릭하여 정렬할 수 있습니다.
          </caption>
          <thead className="sticky top-0 z-10" style={{ background: 'var(--aurora-surface-3)', borderBottom: '1px solid var(--aurora-border-strong)' }}>
            <tr role="row">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSort(col.key) } }}
                  tabIndex={0}
                  className={`px-2 py-2 font-medium whitespace-nowrap cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset transition-colors text-xs ${col.key === 'name' ? 'text-left px-4' : 'text-center'}`}
                  style={{ color: 'var(--aurora-text-secondary)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  role="columnheader"
                  aria-sort={getSortAriaSort(col.key)}
                  aria-label={getSortAriaLabel(col.key)}
                  title={`${col.label} 정렬`}
                >
                  <span className={`flex items-center gap-1 ${col.key === 'name' ? 'justify-start' : 'justify-center'}`}>
                    {col.label}
                    <span aria-hidden="true">{sortIcon(col.key)}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, idx) => {
              const rawPhone = c.phone?.replace(/[^0-9]/g, '') ?? ''
              const date = new Date(c.createdAt)
              const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
              const callStyle = c.callStatus ? (CALL_STATUS_COLORS[c.callStatus] ?? { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }) : null
              const semDateStr = c.seminarDate ? new Date(c.seminarDate).toISOString().split('T')[0] : ''
              const memo = c.adminMemo ?? ''
              const memoShort = memo.length > 10 ? memo.substring(0, 10) + '…' : memo

              return (
                <tr
                  key={c.id}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey) {
                      window.open(`/dashboard/customers/${c.id}`, '_blank')
                    } else if (detailTranslations) {
                      setSelectedCustomerId(c.id)
                    } else {
                      router.push(`/dashboard/customers/${c.id}`)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      if (detailTranslations) setSelectedCustomerId(c.id)
                      else router.push(`/dashboard/customers/${c.id}`)
                    }
                  }}
                  tabIndex={0}
                  role="row"
                  aria-label={`${c.name} 고객 정보`}
                  className="customer-card cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                  style={{
                    borderBottom: idx < sorted.length - 1 ? '1px solid var(--aurora-border)' : 'none',
                    '--tw-ring-color': 'var(--aurora-primary)',
                  } as any}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-3)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                >
                  {/* 1. 등록일(ID) */}
                  <td className="px-2 py-2 whitespace-nowrap tabular-nums">
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}>{dateStr}</span>
                  </td>
                  {/* 2. 버전 */}
                  <td className="px-2 py-2 whitespace-nowrap text-xs" style={{ color: 'var(--aurora-text-muted)' }}>
                    {c.version || 'v1.0'}
                  </td>
                  {/* 3. 담당조교 (admin only) */}
                  {isAdmin && (
                    <td className="px-2 py-2 whitespace-nowrap text-xs" style={{ color: 'var(--aurora-text-muted)' }}>
                      {c.assignments[0]?.consultant?.name ?? '-'}
                    </td>
                  )}
                  {/* 4. 고객명 */}
                  <td className="px-4 py-2 whitespace-nowrap text-left border-l border-r" style={{ borderColor: 'var(--aurora-border)', width: '200px' }}>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold truncate max-w-[110px]" style={{ color: 'var(--aurora-primary-light)' }} title={c.name}>{c.name}</span>
                      <div className="flex flex-wrap gap-1">
                        {c.seminarPaid && (!c.exchangeEmail || !c.discordNickname || !c.cafeNickname || !c.linkcellId) && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }} title={t.badgeMissing ?? '필수정보 누락'}>{t.badgeMissing ?? '누락'}</span>
                        )}
                        {c.utmSource && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)' }} title={`UTM: ${c.utmSource}`}>{t.badgeAd ?? '광고'}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  {/* 5. 연락처 */}
                  <td className="px-2 py-2 whitespace-nowrap">
                    {rawPhone ? (
                      <a href={`tel:${rawPhone}`} onClick={(e) => e.stopPropagation()} className="font-medium transition-colors" style={{ color: 'var(--aurora-text-secondary)' }} onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }} onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-secondary)' }}>
                        {formatPhone(c.phone)}
                      </a>
                    ) : <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>}
                  </td>
                  {/* 6. 세미나결제 */}
                  <td className="px-2 py-2 whitespace-nowrap">
                    {c.seminarPaid
                      ? <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }}>{t.paid ?? '결제완료'}</span>
                      : <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' }}>{t.unpaid ?? '미결제'}</span>
                    }
                  </td>
                  {/* 7. 멤버십상태 */}
                  <td className="px-2 py-2 whitespace-nowrap">
                    {c.membershipStatus && MEMBERSHIP_BADGE[c.membershipStatus] ? (
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: MEMBERSHIP_BADGE[c.membershipStatus].bg, color: MEMBERSHIP_BADGE[c.membershipStatus].color }}>
                        {MEMBERSHIP_BADGE[c.membershipStatus].label}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>
                    )}
                  </td>
                  {/* 8. 통화상태 */}
                  <td className="px-2 py-2 whitespace-nowrap">
                    {c.callStatus && callStyle
                      ? <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: callStyle.bg, color: callStyle.color }}>{c.callStatus}</span>
                      : <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>
                    }
                  </td>
                  {/* 9. 세미나 희망일 */}
                  <td className="px-2 py-2 whitespace-nowrap font-bold" style={{ color: 'var(--aurora-rose)' }}>
                    {semDateStr || <span style={{ color: 'var(--aurora-text-muted)', fontWeight: 'normal' }}>-</span>}
                    {getDdayBadge(c.seminarDate)}
                  </td>
                  {/* 10. 참석재확인 */}
                  <td className="px-2 py-2 whitespace-nowrap">
                    {c.attendanceConfirmed
                      ? <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(56,189,248,0.15)', color: 'var(--aurora-sky)' }}>{t.confirmed ?? '확인됨'}</span>
                      : <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>
                    }
                  </td>
                  {/* 11. 관리자 메모 (admin only) */}
                  {isAdmin && (
                    <td className="px-2 py-2 text-xs text-left max-w-[120px] truncate" style={{ color: 'var(--aurora-text-muted)' }} title={memo}>
                      {memoShort || '-'}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
    {detailTranslations && (
      <DynamicCustomerDetailModal
        customerId={selectedCustomerId}
        isAdmin={isAdmin}
        detailTranslations={detailTranslations}
        onClose={() => setSelectedCustomerId(null)}
      />
    )}
    </>
  )
}
