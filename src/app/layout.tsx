import type { Metadata } from 'next'
import { IBM_Plex_Sans_KR } from 'next/font/google'
import { Geist_Mono } from 'next/font/google'
import './globals.css'
import SessionProvider from '@/components/SessionProvider'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'

const ibmPlexSansKR = IBM_Plex_Sans_KR({
  variable: '--font-ibm-plex-sans-kr',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'CRM 시스템',
  description: '통합 CRM 자동 정산 시스템',
}

export const viewport = {
  themeColor: '#4f46e5',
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
      <body className={`${ibmPlexSansKR.variable} ${geistMono.variable} antialiased`}>
        <NextIntlClientProvider messages={messages}>
          <SessionProvider>{children}</SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
