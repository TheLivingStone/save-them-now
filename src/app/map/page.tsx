import type { Metadata } from 'next'
import { Suspense } from 'react'
import CaseExplorer from '@/components/cases/CaseExplorer'
import { loadCases } from '@/lib/cases/load'
import { toCard } from '@/lib/cases/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Case map' }

export default async function MapPage() {
  const { cases, failed } = await loadCases()
  return (
    <Suspense>
      <CaseExplorer cases={cases.map(toCard)} failed={failed} />
    </Suspense>
  )
}
