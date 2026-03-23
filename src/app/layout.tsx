import type { Metadata } from 'next'
import { Gothic_A1, Outfit, JetBrains_Mono, Bebas_Neue, Oxanium } from 'next/font/google'
import './globals.css'
import SessionProvider from '@/components/SessionProvider'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'

// Vercel Best Practice: bundle-size - 필요한 font weight만 로드
const gothicA1 = Gothic_A1({
  variable: '--font-gothic-a1',
  subsets: ['latin'],
  weight: ['400', '600', '700'], // 300, 500, 800 제거 (약 180KB 절감)
  display: 'swap',
  preload: true, // 중요 폰트 preload
})

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['400', '600'], // 300, 500, 700, 800 제거 (약 240KB 절감)
  display: 'swap',
  preload: true,
})

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400'], // 500 제거 (약 60KB 절감)
  display: 'swap',
  preload: false, // 코드 폰트는 preload 불필요
})

// Data Orchestra / Quantum Particles 디자인 시스템 폰트
const bebasNeue = Bebas_Neue({
  variable: '--font-bebas-neue',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  preload: false,
})

const oxanium = Oxanium({
  variable: '--font-oxanium',
  subsets: ['latin'],
  weight: ['400', '600', '800'],
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'CRM 시스템 - 통합 고객 관리 플랫폼',
  description: '효율적인 고객 관리와 자동 정산을 위한 통합 CRM 시스템. 고객 데이터 관리, 상담 이력 추적, 정산 자동화 기능을 제공합니다.',
  keywords: 'CRM, 고객관리, 정산시스템, 상담관리, 고객데이터베이스',
  authors: [{ name: 'CRM Team' }],
  creator: 'CRM System',
  publisher: 'CRM System',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  openGraph: {
    title: 'CRM 시스템 - 통합 고객 관리 플랫폼',
    description: '효율적인 고객 관리와 자동 정산을 위한 통합 CRM 시스템',
    type: 'website',
    locale: 'ko_KR',
    siteName: 'CRM System',
  },
  twitter: {
    card: 'summary',
    title: 'CRM 시스템',
    description: '통합 고객 관리 플랫폼',
  },
  applicationName: 'CRM System',
  referrer: 'origin-when-cross-origin',
  category: 'business',
}

export const viewport = {
  themeColor: '#06060A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html lang={locale}>
      <body className={`${gothicA1.variable} ${outfit.variable} ${jetbrainsMono.variable} ${bebasNeue.variable} ${oxanium.variable} antialiased`}>
        <NextIntlClientProvider messages={messages}>
          <SessionProvider>{children}</SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
