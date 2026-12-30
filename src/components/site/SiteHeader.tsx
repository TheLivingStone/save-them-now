'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { NAV } from '@/lib/site'

export default function SiteHeader({ accountsOn }: { accountsOn: boolean }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const account = accountsOn
    ? { href: '/auth/signin', label: 'Sign in' }
    : { href: '/dashboard', label: 'Following' }
  const isHere = (href: string) => pathname === href || (href === '/browse' && pathname.startsWith('/cases/'))

  return (
    <header className="sticky top-0 z-[60] border-b border-stn-line bg-stn-ground/95 backdrop-blur-md">
      <div className="mx-auto flex h-[62px] max-w-[1612px] items-center justify-between gap-4 px-5 sm:px-7">
        <Link href="/" className="flex min-h-[44px] shrink-0 items-center gap-[11px]" aria-label="Save Them Now, home">
          <span className="h-[11px] w-[11px] bg-stn-ember shadow-[0_0_14px_rgba(226,96,60,.7)]" />
          <span className="font-serif text-[19px] font-bold leading-none tracking-[.028em] sm:text-[21px]">SAVETHEMNOW</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isHere(item.href) ? 'page' : undefined}
              className="flex items-center whitespace-nowrap rounded-full border border-transparent px-[13px] text-[12px] font-semibold uppercase tracking-[.06em] text-stn-mute transition-colors hover:border-stn-line hover:text-stn-bone aria-[current=page]:border-stn-edge aria-[current=page]:text-stn-bone"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={account.href}
            className="hidden items-center px-3 text-[12px] font-semibold uppercase tracking-[.06em] text-stn-mute hover:text-stn-bone lg:flex"
          >
            {account.label}
          </Link>
          <Link href="/tip" className="btn-solid !min-h-[44px] !px-4 !text-[12px]">
            Give a tip
          </Link>
          <button
            ref={toggle}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-stn-line lg:hidden"
            aria-expanded={open}
            aria-controls="phone-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M3 3l12 12M15 3L3 15" /> : <path d="M2 5h14M2 9h14M2 13h14" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="phone-menu" aria-label="Main" className="border-t border-stn-line bg-stn-ground px-5 pb-5 pt-2 lg:hidden">
          {[...NAV, { href: '/dashboard', label: 'Cases you follow' }, ...(accountsOn ? [account] : [])].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={isHere(item.href) ? 'page' : undefined}
              className="flex min-h-[52px] items-center border-b border-stn-hair text-[17px] text-stn-body last:border-b-0 aria-[current=page]:text-stn-ember"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
