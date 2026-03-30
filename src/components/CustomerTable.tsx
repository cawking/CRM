'use client'

import { useRouter } from 'next/navigation'
import { useState, useMemo, useCallback } from 'react'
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
  seminarSmsSent: boolean
  seminarDate: string | null
  attendanceConfirmed: boolean
  createdAt: string
  version: string | null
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
  const [confirmedMap, setConfirmedMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(customers.map((c) => [c.id, c.attendanceConfirmed]))
  )

  const toggleAttendance = useCallback(async (e: React.MouseEvent, customerId: string) => {
    e.stopPropagation()
    let newVal = false
    setConfirmedMap((prev) => {
      newVal = !prev[customerId]
      return { ...prev, [customerId]: newVal }
    })
    try {
      await fetch(`/api/customers/${customerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceConfirmed: newVal }),
      })
    } catch {
      setConfirmedMap((prev) => ({ ...prev, [customerId]: !newVal }))
    }
  }, [])

  // Vercel Best Practice: rendering-hoist-jsx - columns 메모이제이션으로 불필요한 재생성 방지
  const columns = useMemo(() => [
    { key: 'createdAt', label: t.colDate ?? '등록일' },
    { key: 'version', label: t.colVersion ?? '버전' },
    ...(isAdmin ? [{ key: 'consultant', label: t.colConsultant ?? '담당조교' }] : []),
    { key: 'name', label: t.colName ?? '고객명' },
    { key: 'phone', label: t.colPhone ?? '연락처' },
    { key: 'seminarPaid', label: t.colSeminarPaid ?? '세미나결제' },
    { key: 'seminarSmsSent', label: t.colSmsSent ?? '문자발송' },
    { key: 'membershipStatus', label: t.colMembership ?? '멤버십' },
    { key: 'callStatus', label: t.colCallStatus ?? '통화상태' },
    { key: 'seminarDate', label: t.colSeminarDate ?? '세미나참석일' },
    { key: 'attendanceConfirmed', label: t.colConfirmed ?? '참석재확인' },
    ...(isAdmin ? [{ key: 'adminMemo', label: t.colAdminMemo ?? '관리자메모' }] : []),
  ], [isAdmin, t])

  const sorted = useMemo(() => {
    // Vercel Best Practice: js-early-exit - 조기 반환으로 불필요한 연산 방지
    if (!sort.column) return customers
    if (customers.length <= 1) return customers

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

  if (sorted.length === 0) {
    return <div className="text-center py-16" style={{ color: 'var(--aurora-text-muted)', fontSize: '15px' }}>{t.noData ?? t.noCustomers ?? '데이터가 없습니다.'}</div>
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
      <div style={{ maxHeight: '65vh', overflowY: 'auto' }} role="region" aria-label="고객 목록">
        <table className="w-full text-center table-fixed" role="table" aria-label="고객 정보 테이블" style={{ fontSize: '15px' }}>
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
                  className={`py-1.5 font-medium cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset transition-colors ${
                    col.key === 'name'      ? 'text-center px-1 w-28' :
                    col.key === 'consultant' ? 'text-center w-16 px-0.5' :
                    col.key === 'createdAt' ? 'text-center w-24 px-0.5' :
                    col.key === 'version'   ? 'text-center w-8 px-0.5' :
                    col.key === 'seminarPaid' ? 'text-center w-20 px-0.5' :
                    col.key === 'seminarSmsSent' ? 'text-center w-16 px-0.5' :
                    col.key === 'membershipStatus' ? 'text-center w-12 px-0.5' :
                    col.key === 'callStatus' ? 'text-center w-24 px-0.5' :
                    col.key === 'seminarDate' ? 'text-center w-24 px-0.5' :
                    col.key === 'attendanceConfirmed' ? 'text-center w-24 px-0.5' :
                    col.key === 'adminMemo' ? 'text-center w-44 px-1' :
                    col.key === 'phone'    ? 'text-center w-28 px-0.5' :
                    'text-center px-0.5'
                  }`}
                  style={{ color: 'var(--aurora-text-secondary)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-4)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  role="columnheader"
                  aria-sort={getSortAriaSort(col.key)}
                  aria-label={getSortAriaLabel(col.key)}
                  title={`${col.label} ${t.sortLabel ?? '정렬'}`}
                >
                  <span className="flex items-center gap-0.5 justify-center">
                    {col.label}
                    <span aria-hidden="true" className="text-[10px]">{sortIcon(col.key)}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, idx) => {
              const rawPhone = c.phone?.replace(/[^0-9]/g, '') ?? ''
              const date = new Date(c.createdAt)
              const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
              const callStyle = c.callStatus ? (CALL_STATUS_COLORS[c.callStatus] ?? { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }) : null
              const semDateStr = c.seminarDate ? new Date(c.seminarDate).toISOString().split('T')[0] : ''
              const memo = c.adminMemo ?? ''
              const memoShort = memo.length > 40 ? memo.substring(0, 40) + '…' : memo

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
                  {/* 1. 등록일(YYYY-MM-DD) */}
                  <td className="px-0.5 py-1.5 text-center tabular-nums overflow-hidden">
                    <span className="px-1 py-0.5 rounded" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }}>{dateStr}</span>
                  </td>
                  {/* 2. 버전 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden" style={{ color: 'var(--aurora-text-muted)' }}>
                    {(c as any).version || 'v1'}
                  </td>
                  {/* 3. 담당조교 */}
                  {isAdmin && (
                    <td className="py-1.5 text-center overflow-hidden" style={{ color: 'var(--aurora-text-muted)' }}>
                      <span className="block truncate px-0.5" title={c.assignments[0]?.consultant?.name ?? '-'}>
                        {c.assignments[0]?.consultant?.name ?? '-'}
                      </span>
                    </td>
                  )}
                  {/* 4. 고객명 - [누락][광고] 고객명 순서 */}
                  <td className="px-1 py-1.5 text-center border-l border-r overflow-hidden" style={{ borderColor: 'var(--aurora-border)' }}>
                    <div className="flex items-center justify-center gap-0.5 min-w-0">
                      {c.seminarPaid && (!c.exchangeEmail || !c.discordNickname || !c.cafeNickname || !c.linkcellId) && (
                        <span className="shrink-0 px-1 py-0.5 rounded font-bold" style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>{t.badgeMissing ?? '누락'}</span>
                      )}
                      {c.utmSource && (
                        <span className="shrink-0 px-1 py-0.5 rounded font-bold" style={{ background: 'rgba(129,140,248,0.2)', color: 'var(--aurora-primary-light)' }}>{t.badgeAd ?? '광고'}</span>
                      )}
                      <span className="font-bold truncate" style={{ color: 'var(--aurora-primary-light)' }} title={c.name}>{c.name}</span>
                    </div>
                  </td>
                  {/* 5. 연락처 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden">
                    {rawPhone ? (
                      <a href={`tel:${rawPhone}`} onClick={(e) => e.stopPropagation()} className="font-medium transition-colors tabular-nums" style={{ color: 'var(--aurora-text-secondary)' }} onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }} onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-secondary)' }}>
                        {formatPhone(c.phone)}
                      </a>
                    ) : <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>}
                  </td>
                  {/* 6. 세미나결제 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden">
                    {c.seminarPaid
                      ? <span className="px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap" style={{ background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }}>{t.paid ?? '결제완료'}</span>
                      : <span className="px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap" style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' }}>{t.unpaid ?? '미결제'}</span>
                    }
                  </td>
                  {/* 6-1. 문자발송 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden">
                    {c.seminarSmsSent
                      ? <span className="px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#6366F1' }}>{t.sent ?? '발송'}</span>
                      : <span className="px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)', border: '1px solid var(--aurora-border)' }}>{t.notSent ?? '미발송'}</span>
                    }
                  </td>
                  {/* 7. 멤버십상태 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden">
                    {c.membershipStatus && MEMBERSHIP_BADGE[c.membershipStatus] ? (
                      <span className="px-1.5 py-0.5 rounded-full font-bold whitespace-nowrap" style={{ background: MEMBERSHIP_BADGE[c.membershipStatus].bg, color: MEMBERSHIP_BADGE[c.membershipStatus].color }}>
                        {c.membershipStatus === 'FIRST_PAYMENT' ? (t.firstPayment ?? '첫결제') : c.membershipStatus === 'ACTIVE' ? (t.active ?? '활성') : (t.expired ?? '만료')}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>
                    )}
                  </td>
                  {/* 8. 통화상태 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden">
                    {c.callStatus && callStyle
                      ? <span className="px-1.5 py-0.5 rounded-full font-medium whitespace-nowrap" style={{ background: callStyle.bg, color: callStyle.color }}>{c.callStatus}</span>
                      : <span style={{ color: 'var(--aurora-text-muted)' }}>-</span>
                    }
                  </td>
                  {/* 9. 세미나 참석일 */}
                  <td className="px-0.5 py-1.5 text-center overflow-hidden" style={{ color: 'var(--aurora-rose)', fontWeight: 600 }}>
                    {semDateStr || <span style={{ color: 'var(--aurora-text-muted)', fontWeight: 'normal' }}>-</span>}
                    {getDdayBadge(c.seminarDate)}
                  </td>
                  {/* 10. 참석재확인 - 클릭 가능한 토글 버튼 */}
                  <td className="px-0.5 py-1.5 text-center overflow-visible">
                    <button
                      onClick={(e) => toggleAttendance(e, c.id)}
                      aria-label={t.toggleAttendance ?? '참석 재확인 토글'}
                      className="rounded-full font-medium transition hover:opacity-80 cursor-pointer whitespace-nowrap"
                      style={{
                        background: confirmedMap[c.id] ? 'rgba(56,189,248,0.2)' : 'var(--aurora-surface-4)',
                        color: confirmedMap[c.id] ? 'var(--aurora-sky)' : 'var(--aurora-text-muted)',
                        border: confirmedMap[c.id] ? '1px solid rgba(56,189,248,0.3)' : '1px solid var(--aurora-border)',
                        padding: '2px 10px',
                        minWidth: '72px',
                        display: 'inline-block',
                      }}
                      title={t.toggleAttendance ?? '클릭하면 참석 재확인 상태를 변경합니다'}
                    >
                      {confirmedMap[c.id] ? (t.confirmed ?? '✔ 확인') : (t.unconfirmed ?? '미확인')}
                    </button>
                  </td>
                  {/* 11. 관리자 메모 (admin only) */}
                  {isAdmin && (
                    <td className="px-1 py-1.5 text-center font-bold overflow-hidden" style={{ color: 'var(--aurora-text-muted)' }} title={memo}>
                      <span className="block truncate mx-auto" style={{ maxWidth: '220px' }}>{memoShort || '-'}</span>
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
