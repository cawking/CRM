'use client'

export default function LocaleSwitcher({ locale }: { locale: string }) {
  function switchLocale() {
    const next = locale === 'ko' ? 'en' : 'ko'
    document.cookie = `NEXT_LOCALE=${next};path=/;max-age=31536000`
    // Full page navigation to clear Next.js Router Cache
    window.location.href = window.location.href
  }

  return (
    <button
      onClick={switchLocale}
      className="text-xs text-slate-400 hover:text-slate-700 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 font-medium"
      title={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
      aria-label={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
    >
      {locale === 'ko' ? 'EN' : '한국어'}
    </button>
  )
}
