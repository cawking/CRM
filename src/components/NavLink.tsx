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
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition duration-200 group relative whitespace-nowrap shrink-0 ${
        isActive
          ? 'font-semibold'
          : ''
      }`}
      style={{
        background: isActive ? 'rgba(129, 140, 248, 0.15)' : 'transparent',
        color: isActive ? '#fff' : 'var(--aurora-text-muted)',
        borderBottom: isActive ? '2px solid var(--aurora-primary-light)' : '2px solid transparent',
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
