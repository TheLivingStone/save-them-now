import type { Metadata } from 'next'
import Dashboard from '@/components/account/Dashboard'
import PageHead from '@/components/site/PageHead'
import { loadCases } from '@/lib/cases/load'
import { toCard } from '@/lib/cases/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Following' }

export default async function DashboardPage() {
  const { cases } = await loadCases()
  return (
    <div className="wrap pb-20 pt-11">
      <PageHead label="Following" title="The cases and searches you keep">
        <p>This list lives in this browser. We do not see it, and it will not appear on your other devices.</p>
      </PageHead>
      <Dashboard cases={cases.map(toCard)} />
    </div>
  )
}
