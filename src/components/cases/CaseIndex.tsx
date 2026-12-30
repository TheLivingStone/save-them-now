'use client'

import { useEffect, useMemo, useState } from 'react'
import { filterCases, filtersToQuery } from '@/lib/cases/filter'
import type { CaseCardData } from '@/lib/cases/types'
import CaseCard from './CaseCard'
import FilterPanel from './FilterPanel'
import { useCaseFilters } from './useCaseFilters'

const PAGE = 24

export const stateList = (cases: CaseCardData[]) =>
  Array.from(new Set(cases.map((record) => record.state).filter((state): state is string => Boolean(state)))).sort()

export default function CaseIndex({ cases, failed }: { cases: CaseCardData[]; failed: boolean }) {
  const { filters, change, text, search } = useCaseFilters()
  const [shown, setShown] = useState(PAGE)
  const states = useMemo(() => stateList(cases), [cases])
  const found = useMemo(() => filterCases(cases, filters), [cases, filters])
  const query = filtersToQuery(filters)
  useEffect(() => setShown(PAGE), [query])

  const panel = <FilterPanel filters={filters} text={text} onSearch={search} onChange={change} states={states} showSort />

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[270px_1fr] lg:gap-11">
      <aside className="hidden lg:sticky lg:top-[86px] lg:block">{panel}</aside>
      <details className="panel p-5 lg:hidden">
        <summary className="fold">Search, filter and sort</summary>
        <div className="pt-5">{panel}</div>
      </details>
      <div>
        <p role="status" className="mb-5 text-[15px] text-stn-dim">
          {found.length === cases.length ? `${cases.length} cases` : `${found.length} of ${cases.length} cases`}
        </p>
        {found.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {found.slice(0, shown).map((record) => (
              <CaseCard key={record.id} record={record} />
            ))}
          </div>
        ) : (
          <p className="panel p-8 text-[17px] text-stn-soft">
            {failed ? 'The case records could not be loaded. Please try again later.' : 'No case matches. Try fewer filters.'}
          </p>
        )}
        {found.length > shown && (
          <button type="button" className="btn-line mt-8 w-full" onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, found.length - shown)} more
          </button>
        )}
      </div>
    </div>
  )
}
