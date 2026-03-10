'use client'

export default function LocaleSwitcher({ locale }: { locale: string }) {
  function switchLocale() {
    const next = locale === 'ko' ? 'en' : 'ko'
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000`
    window.location.href = window.location.href
  }

  return (
    <button
      onClick={switchLocale}
      className="text-xs rounded-lg px-2.5 py-1.5 transition-all font-medium focus:outline-none focus-visible:ring-2"
      style={{
        color: 'var(--aurora-text-muted)',
        border: '1px solid var(--aurora-border)',
        '--tw-ring-color': 'var(--aurora-primary)',
      } as any}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-secondary)'
        e.currentTarget.style.borderColor = 'var(--aurora-border-strong)'
        e.currentTarget.style.background = 'var(--aurora-surface-3)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-muted)'
        e.currentTarget.style.borderColor = 'var(--aurora-border)'
        e.currentTarget.style.background = 'transparent'
      }}
      title={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
      aria-label={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
    >
      {locale === 'ko' ? 'EN' : '한국어'}
    </button>
  )
}
