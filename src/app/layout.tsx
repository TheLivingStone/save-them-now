import type { Metadata } from 'next'
import { IBM_Plex_Mono, Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import AuthSessionProvider from '@/components/SessionProvider'
import ServiceWorkerProvider from '@/components/ServiceWorkerProvider'
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'Save Them Now - Missing Persons Intelligence Platform',
  description: 'Curated U.S. missing-person case visibility with cited national context and geographic exploration.',
  manifest: '/manifest.json',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#07090f',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#07090f" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Save Them Now" />
        <link rel="apple-touch-icon" href="/favicon-192x192.png" />
      </head>
      <body className={`${inter.variable} ${spaceGrotesk.variable} ${ibmPlexMono.variable}`}>
        <ClientErrorBoundary>
          <ServiceWorkerProvider>
            <AuthSessionProvider>
              {children}
            </AuthSessionProvider>
          </ServiceWorkerProvider>
        </ClientErrorBoundary>
      </body>
    </html>
  )
}
