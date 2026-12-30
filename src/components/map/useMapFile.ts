'use client'

import { useEffect, useState } from 'react'

/** Loads a map outline after the page is up. The file is served from this site, not from another one. */
export function useMapFile<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    load()
      .then((result) => live && setData(result))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
    // The loader never changes for a given map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { data, failed }
}
