'use client'

import { signOut } from 'next-auth/react'
import { useTranslations } from 'next-intl'

export default function LogoutButton() {
  const t = useTranslations('nav')
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="text-sm text-slate-400 hover:text-slate-700 px-3 py-1.5 rounded-lg transition-colors hover:bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      {t('logout')}
    </button>
  )
}
