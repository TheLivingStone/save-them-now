'use client'

import { SORTS, describeFilters, filtersToQuery, type CaseFilters, type Sort } from '@/lib/cases/filter'
import { STATE_NAMES } from '@/lib/cases/states'
import { CASE_CATEGORIES, CASE_STATUSES } from '@/lib/cases/types'
import { useSavedSearches } from '@/lib/browser-store'

interface FilterPanelProps {
  filters: CaseFilters
  text: string
  onSearch: (value: string) => void
  onChange: (next: Partial<CaseFilters>) => void
  states: string[]
  showSort?: boolean
}

function Chips({ title, value, options, onPick }: { title: string; value: string; options: readonly string[]; onPick: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-3">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {['All', ...options].map((option) => (
          <button key={option} type="button" className="chip" aria-pressed={value === option} onClick={() => onPick(option)}>
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function FilterPanel({ filters, text, onSearch, onChange, states, showSort = false }: FilterPanelProps) {
  const [searches, saveSearches] = useSavedSearches()
  const query = filtersToQuery({ ...filters, sort: 'Newest' })
  const isSaved = searches.some((search) => search.query === query)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <label htmlFor="case-search" className="eyebrow mb-3 block">
          Search
        </label>
        <input
          id="case-search"
          type="search"
          className="field"
          placeholder="Name, city or case number"
          value={text}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>
      <Chips title="Who" value={filters.category} options={CASE_CATEGORIES} onPick={(category) => onChange({ category })} />
      <Chips title="Status" value={filters.status} options={CASE_STATUSES} onPick={(status) => onChange({ status })} />
      <div>
        <label htmlFor="case-state" className="eyebrow mb-3 block">
          State
        </label>
        <select id="case-state" className="field" value={filters.state} onChange={(event) => onChange({ state: event.target.value })}>
          <option value="All">All states</option>
          {states.map((code) => (
            <option key={code} value={code}>
              {STATE_NAMES[code] ?? code}
            </option>
          ))}
        </select>
      </div>
      {showSort && (
        <div>
          <label htmlFor="case-sort" className="eyebrow mb-3 block">
            Sort by
          </label>
          <select id="case-sort" className="field" value={filters.sort} onChange={(event) => onChange({ sort: event.target.value as Sort })}>
            {SORTS.map((sort) => (
              <option key={sort}>{sort}</option>
            ))}
          </select>
        </div>
      )}
      {query && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-line grow"
            disabled={isSaved}
            onClick={() => saveSearches([...searches, { label: describeFilters(filters), query }])}
          >
            {isSaved ? 'Search saved' : 'Save this search'}
          </button>
          <button
            type="button"
            className="btn text-stn-mute hover:text-stn-ember"
            onClick={() => {
              onSearch('')
              onChange({ q: '', category: 'All', status: 'All', state: 'All' })
            }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  )
}
