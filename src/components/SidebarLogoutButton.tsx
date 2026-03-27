'use client'

import { signOut } from 'next-auth/react'
import { useTranslations } from 'next-intl'

export default function SidebarLogoutButton() {
  const t = useTranslations('nav')
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="w-full text-sm px-3 py-2 rounded-lg transition-all cursor-pointer focus:outline-none focus-visible:ring-2"
      style={{
        color: 'var(--aurora-text-muted)',
        background: 'rgba(248, 113, 113, 0.05)',
        border: '1px solid rgba(248, 113, 113, 0.1)',
        '--tw-ring-color': 'var(--aurora-primary)'
      } as any}
      aria-label={t('logout')}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--aurora-rose)'
        e.currentTarget.style.background = 'rgba(248, 113, 113, 0.1)'
        e.currentTarget.style.borderColor = 'rgba(248, 113, 113, 0.2)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--aurora-text-muted)'
        e.currentTarget.style.background = 'rgba(248, 113, 113, 0.05)'
        e.currentTarget.style.borderColor = 'rgba(248, 113, 113, 0.1)'
      }}
    >
      <div className="flex items-center justify-between">
        <span>{t('logout')}</span>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </div>
    </button>
  )
}