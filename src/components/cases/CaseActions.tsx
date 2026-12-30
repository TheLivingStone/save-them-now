'use client'

import { useState } from 'react'
import { useFollowed } from '@/lib/browser-store'

export default function CaseActions({ id, name }: { id: string; name: string }) {
  const [followed, save] = useFollowed()
  const [note, setNote] = useState('')
  const following = followed.includes(id)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: name, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setNote('Link copied.')
    } catch (error) {
      // Closing the share sheet is not a failure
      if ((error as Error).name !== 'AbortError') setNote(`Copy this link: ${url}`)
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-2">
        <button type="button" className="btn-line w-full" onClick={share}>
          Share this case
        </button>
        <button
          type="button"
          className="btn-line w-full"
          aria-pressed={following}
          onClick={() => save(following ? followed.filter((item) => item !== id) : [...followed, id])}
        >
          {following ? 'Stop following' : 'Follow this case'}
        </button>
      </div>
      <p role="status" className="mt-3 break-words text-[14px] text-stn-dim">
        {note || (following ? 'Saved in this browser. See it under Following.' : 'Following is saved in this browser only.')}
      </p>
    </div>
  )
}
