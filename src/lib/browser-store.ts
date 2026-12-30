'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Small lists and settings kept in this browser only. Nothing here is sent anywhere.
 */
const EVENT = 'stn-store'
const cache = new Map<string, { raw: string | null; value: unknown }>()

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(key)
  } catch {
    return fallback // Storage is switched off
  }
  const known = cache.get(key)
  if (known && known.raw === raw) return known.value as T
  let value = fallback
  try {
    if (raw !== null) value = JSON.parse(raw) as T
  } catch {
    // A damaged value counts as empty
  }
  cache.set(key, { raw, value })
  return value
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function useBrowserStore<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback
  )
  const save = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage is full or switched off, so there is nothing to keep
      }
      window.dispatchEvent(new Event(EVENT))
    },
    [key]
  )
  return [value, save] as const
}

const NO_IDS: string[] = []

export interface SavedSearch {
  label: string
  query: string
}
const NO_SEARCHES: SavedSearch[] = []

export const useFollowed = () => useBrowserStore<string[]>('stn.followed', NO_IDS)
export const useSavedSearches = () => useBrowserStore<SavedSearch[]>('stn.searches', NO_SEARCHES)
