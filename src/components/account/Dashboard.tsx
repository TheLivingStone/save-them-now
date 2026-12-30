'use client'

import Link from 'next/link'
import CaseCard from '@/components/cases/CaseCard'
import { useFollowed, useSavedSearches } from '@/lib/browser-store'
import { filterCases, filtersFromQuery } from '@/lib/cases/filter'
import type { CaseCardData } from '@/lib/cases/types'

export default function Dashboard({ cases }: { cases: CaseCardData[] }) {
  const [followed] = useFollowed()
  const [searches, saveSearches] = useSavedSearches()
  const following = followed.flatMap((id) => cases.find((record) => record.id === id) ?? [])
  const gone = followed.length - following.length

  return (
    <div className="flex flex-col gap-14">
      <section aria-labelledby="following">
        <h2 id="following" className="mb-5 font-serif text-[27px] font-semibold">
          Cases you follow
        </h2>
        {following.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {following.map((record) => (
              <CaseCard key={record.id} record={record} />
            ))}
          </div>
        ) : (
          <div className="panel p-8">
            <p className="mb-5 text-[17px] text-stn-soft">You are not following anyone yet. Open a case and press “Follow this case”.</p>
            <Link href="/browse" className="btn-solid">
              Browse cases
            </Link>
          </div>
        )}
        {gone > 0 && (
          <p className="mt-4 text-[15px] text-stn-dim">
            {gone === 1 ? 'One case you followed is' : `${gone} cases you followed are`} no longer in the list.
          </p>
        )}
      </section>

      <section aria-labelledby="searches">
        <h2 id="searches" className="mb-5 font-serif text-[27px] font-semibold">
          Saved searches
        </h2>
        {searches.length ? (
          <ul className="panel overflow-hidden">
            {searches.map((search) => (
              <li key={search.query} className="flex flex-wrap items-center justify-between gap-3 border-b border-stn-line px-5 py-3 last:border-b-0">
                <Link href={`/browse?${search.query}`} className="flex items-center text-[17px] hover:text-stn-ember">
                  <span>
                    {search.label}
                    <span className="ml-3 text-[14.5px] text-stn-dim">
                      {filterCases(cases, filtersFromQuery(new URLSearchParams(search.query))).length} now
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  className="chip"
                  aria-label={`Remove ${search.label}`}
                  onClick={() => saveSearches(searches.filter((item) => item.query !== search.query))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="panel p-8 text-[17px] text-stn-soft">Filter the cases, then press “Save this search” to keep it here.</p>
        )}
      </section>
    </div>
  )
}
