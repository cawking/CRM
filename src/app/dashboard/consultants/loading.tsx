export default function ConsultantsLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-10 w-48 rounded-lg" style={{ background: 'var(--aurora-surface-3)' }} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 rounded-xl" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }} />
        ))}
      </div>
    </div>
  )
}
