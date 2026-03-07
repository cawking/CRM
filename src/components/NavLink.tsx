'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type React from 'react'

export default function NavLink({
  href,
  icon,
  label,
}: {
  href: string
  icon: React.ReactNode
  label: string
}) {
  const pathname = usePathname()
  const isActive = pathname === href

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={`flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-all duration-150 group relative ${
        isActive
          ? 'bg-white/10 text-white font-medium nav-active-bar'
          : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
      }`}
    >
      <span className={`transition-colors duration-150 ${isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-400'}`}>
        {icon}
      </span>
      {label}
    </Link>
  )
}
