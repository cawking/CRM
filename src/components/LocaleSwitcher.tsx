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
      className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded px-2 py-1 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      title={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
      aria-label={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
    >
      {locale === 'ko' ? 'EN' : '한국어'}
    </button>
  )
}
