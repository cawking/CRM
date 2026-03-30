'use client'

import { signOut } from 'next-auth/react'
import { useTranslations } from 'next-intl'

export default function LogoutButton() {
  const t = useTranslations('nav')
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="text-[15px] px-3 py-1.5 rounded-lg transition cursor-pointer focus:outline-none focus-visible:ring-2"
      style={{ color: 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
      aria-label={t('logout')}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--aurora-rose)'
        e.currentTarget.style.background = 'var(--aurora-rose-glow)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-muted)'
        e.currentTarget.style.background = 'transparent'
      }}
    >
      {t('logout')}
    </button>
  )
}
