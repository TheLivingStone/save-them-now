'use client'

import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'
import { useFollowed, useSavedSearches } from '@/lib/browser-store'
import { ACCOUNTS_ON } from '@/lib/site'

export default function Settings() {
  const { data: session } = useSession()
  const [followed, saveFollowed] = useFollowed()
  const [searches, saveSearches] = useSavedSearches()
  const empty = followed.length === 0 && searches.length === 0

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <section className="panel p-7">
        <h2 className="mb-3 font-serif text-[24px] font-semibold">Account</h2>
        {session?.user ? (
          <>
            <p className="mb-5 break-words text-[16.5px] text-stn-soft">Signed in as {session.user.email ?? session.user.name}.</p>
            <button type="button" className="btn-line" onClick={() => signOut({ callbackUrl: '/' })}>
              Sign out
            </button>
          </>
        ) : ACCOUNTS_ON ? (
          <>
            <p className="mb-5 text-[16.5px] text-stn-soft">You are not signed in. You can follow cases without an account.</p>
            <Link href="/auth/signin" className="btn-solid">
              Sign in
            </Link>
          </>
        ) : (
          <p className="text-[16.5px] leading-relaxed text-stn-soft">
            This demo has no accounts. You do not need one to follow a case or save a search.
          </p>
        )}
      </section>
      <section className="panel p-7">
        <h2 className="mb-3 font-serif text-[24px] font-semibold">Saved in this browser</h2>
        <dl className="mb-5">
          <div className="fact">
            <dt>Cases you follow</dt>
            <dd>{followed.length}</dd>
          </div>
          <div className="fact">
            <dt>Saved searches</dt>
            <dd>{searches.length}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="btn-line"
          disabled={empty}
          onClick={() => {
            if (!window.confirm('Remove every followed case and saved search from this browser?')) return
            saveFollowed([])
            saveSearches([])
          }}
        >
          {empty ? 'Nothing saved' : 'Clear all'}
        </button>
      </section>
    </div>
  )
}
