'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { filtersFromQuery, filtersToQuery, type CaseFilters } from '@/lib/cases/filter'

/** Filters live in the page address, so a filtered view can be shared or saved. */
export function useCaseFilters() {
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const filters = useMemo(() => filtersFromQuery(new URLSearchParams(query)), [query])

  // The box keeps its own text, because the address drops a trailing space while someone types
  const [text, setText] = useState(filters.q)
  useEffect(() => {
    setText((current) => (current.trim() === filters.q ? current : filters.q))
  }, [filters.q])

  const change = useCallback(
    (next: Partial<CaseFilters>) => {
      const nextQuery = filtersToQuery({ ...filters, ...next })
      window.history.replaceState(null, '', nextQuery ? `${pathname}?${nextQuery}` : pathname)
    },
    [filters, pathname]
  )

  const search = useCallback(
    (value: string) => {
      setText(value)
      change({ q: value })
    },
    [change]
  )

  return { filters, change, text, search }
}
