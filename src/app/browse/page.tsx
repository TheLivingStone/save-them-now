import type { Metadata } from 'next'
import { Suspense } from 'react'
import CaseIndex from '@/components/cases/CaseIndex'
import PageHead from '@/components/site/PageHead'
import { loadCases } from '@/lib/cases/load'
import { toCard } from '@/lib/cases/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Browse cases' }

export default async function BrowsePage() {
  const { cases, failed } = await loadCases()
  return (
    <div className="wrap pb-20 pt-11">
      <PageHead label="Case index" title="Browse every case" />
      <Suspense>
        <CaseIndex cases={cases.map(toCard)} failed={failed} />
      </Suspense>
    </div>
  )
}
