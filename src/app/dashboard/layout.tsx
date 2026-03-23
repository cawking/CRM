import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import type React from 'react'
import LogoutButton from '@/components/LogoutButton'
import LocaleSwitcher from '@/components/LocaleSwitcher'
import NavLink from '@/components/NavLink'
import { getTranslations, getLocale } from 'next-intl/server'
import OrchestraLayout from '@/components/orchestra/OrchestraLayout'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const user = session.user as any
  const isAdmin = user.role === 'ADMIN'

  const t = await getTranslations('nav')
  const r = await getTranslations('roles')
  const locale = await getLocale()

  const NAV_ITEMS: { href: string; label: string; adminOnly: boolean; consultantOnly?: boolean; icon: React.ReactNode }[] = [
    {
      href: '/dashboard/customers',
      label: t('customers'),
      adminOnly: false,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="customers-icon">
          <title id="customers-icon">고객 관리</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      href: '/dashboard/analytics',
      label: t('analytics'),
      adminOnly: true,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="analytics-icon">
          <title id="analytics-icon">분석</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      ),
    },
    {
      href: '/dashboard/consultants',
      label: t('consultants'),
      adminOnly: true,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="consultants-icon">
          <title id="consultants-icon">조교 관리</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
    {
      href: '/dashboard/settings',
      label: t('settings'),
      adminOnly: false,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="settings-icon">
          <title id="settings-icon">설정</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
        </svg>
      ),
    },
    {
      href: '/dashboard/audit',
      label: t('audit'),
      adminOnly: true,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="audit-icon">
          <title id="audit-icon">감사 로그</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      ),
    },
    {
      href: '/dashboard/referral',
      label: t('referral'),
      adminOnly: false,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="referral-icon">
          <title id="referral-icon">레퍼럴</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
    },
    {
      href: '/dashboard/settlements',
      label: t('settlements'),
      adminOnly: true,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="settlements-icon">
          <title id="settlements-icon">정산 관리</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
        </svg>
      ),
    },
    {
      href: '/dashboard/settlements/mine',
      label: t('mySettlements'),
      adminOnly: false,
      consultantOnly: true,
      icon: (
        <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} role="img" aria-labelledby="my-settlements-icon">
          <title id="my-settlements-icon">내 정산</title>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
  ]

  return (
    <OrchestraLayout>
      <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ background: 'var(--aurora-bg)' }}>
        {/* Skip link */}
        <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2"
        style={{ background: 'var(--aurora-surface-3)', color: 'var(--aurora-primary-light)' }}
      >
        본문으로 건너뛰기
      </a>

      {/* Header */}
      <header
        className="px-6 h-16 flex items-center justify-between shrink-0 z-10"
        style={{
          background: 'rgba(6, 6, 10, 0.8)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--aurora-border)',
        }}
      >
        <div className="flex items-center gap-3">
          {/* Logo mark */}
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(45, 212, 191, 0.15))' }}>
            <svg className="w-4.5 h-4.5" style={{ color: 'var(--aurora-primary-light)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} role="img" aria-labelledby="logo-icon">
              <title id="logo-icon">CRM 로고</title>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <span className="font-bold text-sm tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--aurora-text)' }}>CRM</span>
          <span
            className="text-xs px-2.5 py-1 rounded-full font-medium"
            style={{
              background: isAdmin ? 'rgba(129, 140, 248, 0.15)' : 'rgba(45, 212, 191, 0.15)',
              color: isAdmin ? 'var(--aurora-primary-light)' : 'var(--aurora-teal)',
              border: `1px solid ${isAdmin ? 'rgba(129, 140, 248, 0.2)' : 'rgba(45, 212, 191, 0.2)'}`,
            }}
          >
            {isAdmin ? r('admin') : r('consultant')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} />
          <span className="text-sm hidden sm:block font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{user.name ?? user.email}</span>
          <LogoutButton />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className="w-44 shrink-0 hidden md:flex md:flex-col md:justify-between overflow-y-auto"
          style={{
            background: 'linear-gradient(180deg, var(--crm-sidebar-from), var(--crm-sidebar-to))',
            borderRight: '1px solid var(--aurora-border)',
          }}
        >
          <div>
            {/* Brand */}
            <div className="px-5 pt-6 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(129, 140, 248, 0.15)' }} aria-hidden="true">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--aurora-primary)' }} />
                </div>
                <span className="text-sm font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'rgba(255,255,255,0.9)' }}>CRM System</span>
              </div>
            </div>

            <div className="mx-4 mb-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} />

            <nav className="px-3 space-y-0.5" aria-label="메인 메뉴" style={{ fontSize: '25px' }}>
              {NAV_ITEMS.filter((item) => (!item.adminOnly || isAdmin) && (!item.consultantOnly || !isAdmin)).map((item) => (
                <NavLink key={item.href} href={item.href} icon={item.icon} label={item.label} />
              ))}
            </nav>
          </div>

          {/* User panel */}
          <div className="px-3 pb-4">
            <div className="mx-1 mb-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} />
            <div className="px-3 py-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <p className="text-xs font-medium truncate" style={{ color: 'var(--aurora-text-secondary)' }}>{user.name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--aurora-text-muted)' }}>{user.email}</p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main id="main-content" className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          {children}
        </main>
      </div>
    </div>
    </OrchestraLayout>
  )
}
