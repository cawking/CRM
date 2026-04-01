export default function SettlementsLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-10 w-48 rounded-lg" style={{ background: 'var(--aurora-surface-3)' }} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }} />
        ))}
      </div>
      <div className="h-16 rounded-xl" style={{ background: 'var(--aurora-surface-3)' }} />
      <div className="rounded-xl overflow-hidden" style={{ background: 'var(--aurora-surface-2)', border: '1px solid var(--aurora-border)' }}>
        <div className="h-12" style={{ background: 'var(--aurora-surface-3)' }} />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14" style={{ borderBottom: '1px solid var(--aurora-border)' }} />
        ))}
      </div>
    </div>
  )
}
