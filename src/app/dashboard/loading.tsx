export default function DashboardLoading() {
  return (
    <div className="animate-pulse space-y-4">
      {/* 통계카드 스켈레톤 */}
      <div className="grid grid-cols-8 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-[86px] rounded-xl" style={{ background: 'var(--aurora-surface-3)' }} />
        ))}
      </div>
      {/* 필터 스켈레톤 */}
      <div className="h-12 rounded-xl" style={{ background: 'var(--aurora-surface-3)' }} />
      {/* 테이블 스켈레톤 */}
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--aurora-surface-2)', border: '1px solid var(--aurora-border)' }}>
        <div className="h-10" style={{ background: 'var(--aurora-surface-3)' }} />
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-10" style={{ borderBottom: '1px solid var(--aurora-border)' }} />
        ))}
      </div>
    </div>
  )
}
