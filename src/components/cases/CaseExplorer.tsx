'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import UsCaseMap, { placesOnMap } from '@/components/map/UsCaseMap'
import { filterCases } from '@/lib/cases/filter'
import { ageAndSex, missingLabel } from '@/lib/cases/format'
import { STATE_NAMES } from '@/lib/cases/states'
import { CASE_STATUSES, STATUS_COLOR, type CaseCardData } from '@/lib/cases/types'
import { stateList } from './CaseIndex'
import FilterPanel from './FilterPanel'
import Portrait from './Portrait'
import { useCaseFilters } from './useCaseFilters'

const MAX_ROWS = 100

export default function CaseExplorer({ cases, failed }: { cases: CaseCardData[]; failed: boolean }) {
  const { filters, change, text, search } = useCaseFilters()
  const states = useMemo(() => stateList(cases), [cases])
  const found = useMemo(() => filterCases(cases, filters), [cases, filters])
  const places = useMemo(() => placesOnMap(found), [found])
  const onMap = places.reduce((sum, place) => sum + place.cases.length, 0)
  const state = filters.state === 'All' ? undefined : filters.state

  const panel = <FilterPanel filters={filters} text={text} onSearch={search} onChange={change} states={states} />

  return (
    <div className="grid lg:h-[calc(100dvh-62px)] lg:min-h-[620px] lg:grid-cols-[280px_1fr] xl:grid-cols-[290px_1fr_350px]">
      <aside className="hidden overflow-y-auto border-r border-stn-line bg-stn-band p-6 lg:row-span-2 lg:block xl:row-span-1">{panel}</aside>

      <section className="relative flex min-w-0 flex-col" aria-label="Map">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 sm:px-6">
          <h1 className="font-serif text-[26px] font-semibold leading-tight">{state ? STATE_NAMES[state] ?? state : 'Case map'}</h1>
          {state ? (
            <button type="button" className="chip" onClick={() => change({ state: 'All' })}>
              Back to the whole country
            </button>
          ) : (
            <span className="text-[14px] text-stn-dim">Pick a state to zoom in</span>
          )}
        </div>
        <div className="flex grow items-center px-3 py-4 sm:px-6">
          <div className="mx-auto w-full" style={{ maxWidth: 'min(100%, calc((100dvh - 240px) * 1.6))' }}>
            <UsCaseMap
              cases={found}
              state={state}
              onPickState={(code) => change({ state: code ?? 'All' })}
              onPickPlace={search}
              label={`Map of the United States with ${onMap} cases`}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pb-5 text-[14px] text-stn-mute sm:px-6">
          {CASE_STATUSES.map((status) => (
            <span key={status} className="flex items-center gap-2">
              <span className="h-[10px] w-[10px] rounded-full" style={{ background: STATUS_COLOR[status] }} />
              {status}
            </span>
          ))}
          <span className="text-stn-dim">A dot marks the city in the record, not a live position.</span>
        </div>
      </section>

      <details className="mx-5 mb-5 rounded-[20px] border border-stn-line bg-stn-panel p-5 lg:hidden">
        <summary className="fold">Search and filter</summary>
        <div className="pt-5">{panel}</div>
      </details>

      <section
        aria-label="Cases on the map"
        className="border-t border-stn-line bg-stn-band lg:min-h-0 lg:overflow-y-auto xl:border-l xl:border-t-0"
      >
        <p role="status" className="sticky top-0 z-10 border-b border-stn-line bg-stn-band px-5 py-4 text-[14.5px] text-stn-dim">
          {found.length} of {cases.length} cases{onMap < found.length ? `, ${found.length - onMap} with no spot on the map` : ''}
        </p>
        {found.length === 0 && (
          <p className="p-6 text-[16px] text-stn-soft">
            {failed ? 'The case records could not be loaded. Please try again later.' : 'No case matches. Try fewer filters.'}
          </p>
        )}
        <ul>
          {found.slice(0, MAX_ROWS).map((record) => (
            <li key={record.id}>
              <Link href={`/cases/${record.id}`} className="flex gap-4 border-b border-stn-hair px-5 py-4 transition-colors hover:bg-stn-raised">
                <Portrait record={record} size="small" className="h-16 w-14" />
                <span className="min-w-0">
                  <span className="block font-serif text-[19px] font-semibold leading-tight">{record.name}</span>
                  <span className="mt-1 block text-[14px] text-stn-mute">
                    {ageAndSex(record)} · {record.place}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-3 text-[13.5px] font-semibold">
                    <span style={{ color: STATUS_COLOR[record.status] }}>{record.status}</span>
                    <span className="text-stn-dim">{missingLabel(record)}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {found.length > MAX_ROWS && (
          <p className="p-5 text-[14.5px] text-stn-dim">The first {MAX_ROWS} are listed. Filter, or open Browse, to see the rest.</p>
        )}
      </section>
    </div>
  )
}
