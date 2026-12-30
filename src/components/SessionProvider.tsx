'use client'

import { SessionProvider } from 'next-auth/react'
import { ACCOUNTS_ON } from '@/lib/site'

export default function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  // With accounts off, pass an empty session so the page never asks the server for one
  return <SessionProvider session={ACCOUNTS_ON ? undefined : null}>{children}</SessionProvider>
}
