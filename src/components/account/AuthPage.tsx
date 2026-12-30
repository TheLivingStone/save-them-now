import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Suspense } from 'react'
import { ACCOUNTS_ON } from '@/lib/site'

const AuthPanel = dynamic(() => import('./AuthPanel'))

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  return (
    <div className="mx-auto max-w-[520px] px-5 py-16 sm:py-20">
      <h1 className="page-title mb-3 text-center">{mode === 'signup' ? 'Create an account' : 'Sign in'}</h1>
      <p className="mb-8 text-center text-[17px] leading-relaxed text-stn-soft">You never need an account to see a case.</p>
      {ACCOUNTS_ON ? (
        <Suspense>
          <AuthPanel mode={mode} />
        </Suspense>
      ) : (
        <div className="panel p-8 text-center">
          <p className="mb-6 text-[17px] leading-relaxed text-stn-soft">
            Accounts are switched off in this demo. You can still follow cases. They are saved in this browser.
          </p>
          <Link href="/dashboard" className="btn-solid">
            See cases you follow
          </Link>
        </div>
      )}
    </div>
  )
}
