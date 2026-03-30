'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import { signOut } from 'next-auth/react'

interface NavItem {
  href: string
  label: string
  icon: string
  color: string
  adminOnly?: boolean
}

export default function QuantumSidebar({ user, translations: t }: any) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const navItems: NavItem[] = [
    {
      href: '/dashboard',
      label: t('nav.dashboard'),
      icon: '◈',
      color: 'cyan',
    },
    {
      href: '/dashboard/customers',
      label: t('nav.customers'),
      icon: '◉',
      color: 'magenta',
    },
    {
      href: '/dashboard/consultants',
      label: t('nav.consultants'),
      icon: '◆',
      color: 'lime',
      adminOnly: true,
    },
    {
      href: '/dashboard/settlements',
      label: t('nav.settlements'),
      icon: '◎',
      color: 'amber',
      adminOnly: true,
    },
    {
      href: '/dashboard/settlements/mine',
      label: t('nav.mySettlements'),
      icon: '◇',
      color: 'violet',
    },
    {
      href: '/dashboard/audit',
      label: t('nav.audit'),
      icon: '◊',
      color: 'cyan',
      adminOnly: true,
    },
    {
      href: '/dashboard/referral',
      label: t('nav.referral'),
      icon: '◍',
      color: 'magenta',
    },
    {
      href: '/dashboard/settings',
      label: t('nav.settings'),
      icon: '⚙',
      color: 'lime',
    },
  ]

  const filteredNavItems = navItems.filter(
    item => !item.adminOnly || user?.role === 'ADMIN'
  )

  if (!mounted) return null

  return (
    <>
      <style jsx>{`
        .quantum-sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          width: 280px;
          background: linear-gradient(180deg,
            rgba(10, 14, 23, 0.95) 0%,
            rgba(26, 31, 46, 0.95) 100%);
          backdrop-filter: blur(20px);
          border-right: 1px solid rgba(0, 217, 255, 0.2);
          z-index: 40;
          transition: transform 0.4s cubic-bezier(0.23, 1, 0.32, 1);
        }

        .quantum-sidebar.closed {
          transform: translateX(-100%);
        }

        @media (max-width: 1024px) {
          .quantum-sidebar {
            transform: translateX(-100%);
          }

          .quantum-sidebar.open {
            transform: translateX(0);
          }
        }

        .sidebar-header {
          padding: 2rem;
          border-bottom: 1px solid rgba(0, 217, 255, 0.1);
          position: relative;
          overflow: hidden;
        }

        .sidebar-header::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 100%;
          background: linear-gradient(90deg,
            rgba(0, 217, 255, 0.1) 0%,
            rgba(255, 0, 128, 0.1) 100%);
          animation: slide 3s linear infinite;
        }

        @keyframes slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .logo {
          font-family: 'Syne', sans-serif;
          font-size: 1.75rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          background: linear-gradient(120deg, #00D9FF 0%, #FF0080 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          position: relative;
          z-index: 1;
        }

        .user-info {
          padding: 1.5rem 2rem;
          border-bottom: 1px solid rgba(0, 217, 255, 0.1);
        }

        .user-name {
          font-family: 'DM Sans', sans-serif;
          font-size: 0.875rem;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 0.25rem;
        }

        .user-role {
          font-family: 'Space Mono', monospace;
          font-size: 0.75rem;
          color: var(--quantum-cyan);
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }

        .nav-list {
          padding: 1rem 0;
        }

        .nav-item {
          position: relative;
          margin: 0.25rem 0;
        }

        .nav-link {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem 2rem;
          color: rgba(255, 255, 255, 0.6);
          text-decoration: none;
          transition: transform 0.3s ease, opacity 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .nav-link::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 4px;
          height: 0;
          background: var(--item-color);
          transition: height 0.3s ease;
        }

        .nav-link::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg,
            transparent 0%,
            var(--item-color) 50%,
            transparent 100%);
          opacity: 0;
          transform: translateX(-100%);
          transition: transform 0.5s ease, opacity 0.5s ease;
        }

        .nav-link:hover {
          color: var(--item-color);
          padding-left: 2.5rem;
        }

        .nav-link:hover::before {
          height: 100%;
        }

        .nav-link:hover::after {
          opacity: 0.1;
          transform: translateX(0);
        }

        .nav-link.active {
          color: var(--item-color);
          background: linear-gradient(90deg,
            rgba(0, 217, 255, 0.1) 0%,
            transparent 100%);
        }

        .nav-link.active::before {
          height: 100%;
        }

        .nav-icon {
          font-size: 1.5rem;
          color: var(--item-color);
          transition: transform 0.3s ease;
        }

        .nav-link:hover .nav-icon {
          transform: rotate(180deg) scale(1.2);
        }

        .nav-label {
          font-family: 'DM Sans', sans-serif;
          font-size: 0.9rem;
          font-weight: 500;
          letter-spacing: 0.02em;
        }

        .sidebar-footer {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 2rem;
          border-top: 1px solid rgba(0, 217, 255, 0.1);
        }

        .logout-button {
          width: 100%;
          padding: 1rem;
          background: transparent;
          border: 2px solid rgba(255, 0, 128, 0.5);
          color: rgba(255, 0, 128, 0.9);
          font-family: 'Syne', sans-serif;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          cursor: pointer;
          transition: background-color 0.3s ease, color 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .logout-button::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg,
            rgba(255, 0, 128, 0.2) 0%,
            rgba(255, 0, 128, 0) 100%);
          transform: translateX(-100%);
          transition: transform 0.5s ease;
        }

        .logout-button:hover {
          background: rgba(255, 0, 128, 0.1);
          border-color: rgba(255, 0, 128, 1);
          color: rgba(255, 0, 128, 1);
          transform: scale(1.02);
        }

        .logout-button:hover::before {
          transform: translateX(0);
        }

        .mobile-toggle {
          position: fixed;
          top: 1rem;
          left: 1rem;
          z-index: 50;
          width: 48px;
          height: 48px;
          background: rgba(10, 14, 23, 0.9);
          border: 2px solid rgba(0, 217, 255, 0.3);
          color: var(--quantum-cyan);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;
        }

        @media (min-width: 1024px) {
          .mobile-toggle {
            display: none;
          }
        }

        .mobile-toggle:hover {
          background: rgba(0, 217, 255, 0.1);
          border-color: var(--quantum-cyan);
          transform: rotate(90deg);
        }

        .overlay {
          position: fixed;
          inset: 0;
          background: rgba(10, 14, 23, 0.8);
          backdrop-filter: blur(5px);
          z-index: 39;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
        }

        .overlay.active {
          opacity: 1;
          pointer-events: auto;
        }

        @media (min-width: 1024px) {
          .overlay {
            display: none;
          }
        }
      `}</style>

      <button
        className="mobile-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle menu"
      >
        {isOpen ? '✕' : '☰'}
      </button>

      <div
        className={`overlay ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(false)}
      />

      <aside className={`quantum-sidebar ${isOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo">QUANTUM</div>
        </div>

        <div className="user-info">
          <div className="user-name">{user?.name || user?.email}</div>
          <div className="user-role">{user?.role}</div>
        </div>

        <nav className="nav-list">
          {filteredNavItems.map((item) => (
            <div key={item.href} className="nav-item">
              <Link
                href={item.href}
                className={`nav-link ${pathname === item.href ? 'active' : ''}`}
                style={{
                  '--item-color': `var(--quantum-${item.color})`,
                } as any}
                onMouseEnter={() => setHoveredItem(item.href)}
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() => setIsOpen(false)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </Link>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="logout-button"
            onClick={() => signOut({ callbackUrl: '/login' })}
          >
            {t('nav.logout')}
          </button>
        </div>
      </aside>
    </>
  )
}