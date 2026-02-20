import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Sora } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const sora = Sora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sora',
})

export const metadata: Metadata = {
  title: 'MindScoreAI - AI Mental Wellness Tracking',
  description: 'Track your mental wellness with AI-powered check-ins and personalized insights',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFF8F1' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1220' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
      </head>
      <body className={sora.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
