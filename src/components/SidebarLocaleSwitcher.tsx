'use client'

export default function SidebarLocaleSwitcher({ locale }: { locale: string }) {
  function switchLocale() {
    const next = locale === 'ko' ? 'en' : 'ko'
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000`
    window.location.href = window.location.href
  }

  return (
    <button
      onClick={switchLocale}
      className="rounded-lg px-2 py-1 transition font-medium focus:outline-none focus-visible:ring-2 shrink-0"
      style={{
        color: 'var(--aurora-text-muted)',
        border: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(255,255,255,0.02)',
        '--tw-ring-color': 'var(--aurora-primary)',
      } as any}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-secondary)'
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'
        e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-muted)'
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'
        e.currentTarget.style.background = 'rgba(255,255,255,0.02)'
      }}
      title={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
      aria-label={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
    >
      <div className="flex items-center justify-between">
        <span aria-hidden="true">🌐</span>
        <span>{locale === 'ko' ? 'English' : '한국어'}</span>
      </div>
    </button>
  )
}