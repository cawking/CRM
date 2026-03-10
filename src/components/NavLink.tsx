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
      className={`flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-xl transition-all duration-200 group relative ${
        isActive
          ? 'font-medium nav-active-bar'
          : ''
      }`}
      style={{
        background: isActive ? 'rgba(129, 140, 248, 0.1)' : 'transparent',
        color: isActive ? 'var(--aurora-text)' : 'var(--aurora-text-muted)',
      }}
      onMouseEnter={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'
          e.currentTarget.style.color = 'var(--aurora-text-secondary)'
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.color = 'var(--aurora-text-muted)'
        }
      }}
    >
      <span style={{ color: isActive ? 'var(--aurora-primary)' : 'inherit' }}>
        {icon}
      </span>
      {label}
    </Link>
  )
}
