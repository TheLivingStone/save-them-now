import type { Metadata, Viewport } from 'next'
import { Figtree, Source_Serif_4 } from 'next/font/google'
import './globals.css'
import AuthSessionProvider from '@/components/SessionProvider'
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary'
import SampleNotice from '@/components/site/SampleNotice'
import SiteFooter from '@/components/site/SiteFooter'
import SiteHeader from '@/components/site/SiteHeader'
import { IS_DEMO } from '@/lib/cases/load'
import { ACCOUNTS_ON } from '@/lib/site'

const sans = Figtree({ subsets: ['latin'], variable: '--font-sans' })
const serif = Source_Serif_4({ subsets: ['latin'], variable: '--font-serif', axes: ['opsz'], style: ['normal', 'italic'] })

export const metadata: Metadata = {
  title: { default: 'Save Them Now', template: '%s | Save Them Now' },
  description: 'Missing-person records on one map, each with its case number and its source.',
  // Keep made-up cases out of search results
  robots: IS_DEMO ? { index: false, follow: false } : undefined
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#14110F'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a href="#content" className="skip-to-content">
          Skip to content
        </a>
        <AuthSessionProvider>
          <SiteHeader accountsOn={ACCOUNTS_ON} />
          {IS_DEMO && <SampleNotice />}
          <ClientErrorBoundary>
            <main id="content">{children}</main>
          </ClientErrorBoundary>
          <SiteFooter />
        </AuthSessionProvider>
      </body>
    </html>
  )
}
