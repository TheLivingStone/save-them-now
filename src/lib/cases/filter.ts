import { CASE_CATEGORIES, CASE_STATUSES } from './types.ts'
import type { CaseCardData } from './types.ts'

export const SORTS = ['Newest', 'Longest missing', 'Recently updated'] as const
export type Sort = (typeof SORTS)[number]

export interface CaseFilters {
  q: string
  category: string
  status: string
  state: string
  sort: Sort
}

export const NO_FILTERS: CaseFilters = { q: '', category: 'All', status: 'All', state: 'All', sort: 'Newest' }

export function filterCases<T extends CaseCardData>(cases: T[], filters: CaseFilters): T[] {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean)

  return cases
    .filter((record) => {
      if (filters.category !== 'All' && record.category !== filters.category) return false
      if (filters.status !== 'All' && record.status !== filters.status) return false
      if (filters.state !== 'All' && record.state !== filters.state) return false
      const text = [record.name, record.place, record.caseNumber, record.agency].join(' ').toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => {
      if (filters.sort === 'Recently updated') return (b.updated ?? '').localeCompare(a.updated ?? '')
      // Cases with no date go last either way
      if (!a.lastContact || !b.lastContact) return a.lastContact ? -1 : b.lastContact ? 1 : 0
      return filters.sort === 'Longest missing'
        ? a.lastContact.localeCompare(b.lastContact)
        : b.lastContact.localeCompare(a.lastContact)
    })
}

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

export function filtersFromQuery(query: URLSearchParams): CaseFilters {
  const state = query.get('state') ?? ''
  return {
    q: (query.get('q') ?? '').slice(0, 80),
    category: pick(query.get('category'), ['All', ...CASE_CATEGORIES], 'All'),
    status: pick(query.get('status'), ['All', ...CASE_STATUSES], 'All'),
    state: /^[A-Z]{2}$/.test(state) ? state : 'All',
    sort: pick(query.get('sort'), SORTS, 'Newest')
  }
}

export function filtersToQuery(filters: CaseFilters) {
  const query = new URLSearchParams()
  if (filters.q.trim()) query.set('q', filters.q.trim())
  if (filters.category !== 'All') query.set('category', filters.category)
  if (filters.status !== 'All') query.set('status', filters.status)
  if (filters.state !== 'All') query.set('state', filters.state)
  if (filters.sort !== 'Newest') query.set('sort', filters.sort)
  return query.toString()
}

export function describeFilters(filters: CaseFilters) {
  const parts = [
    filters.q.trim() && `“${filters.q.trim()}”`,
    filters.category !== 'All' && filters.category,
    filters.status !== 'All' && filters.status,
    filters.state !== 'All' && filters.state
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Every case'
}
