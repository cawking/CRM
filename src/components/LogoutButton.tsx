'use client'

import { signOut } from 'next-auth/react'
import { useTranslations } from 'next-intl'

export default function LogoutButton() {
  const t = useTranslations('nav')
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="text-sm text-gray-500 hover:text-gray-900 border border-gray-200 rounded-lg px-3 py-1.5 transition-colors hover:border-gray-400 cursor-pointer"
    >
      {t('logout')}
    </button>
  )
}
