'use client'

import { GoogleAuthProvider, signInWithPopup, signOut as leaveFirebase } from 'firebase/auth'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { firebaseAuth } from '@/lib/auth/firebase-auth'
import { safeReturnPath } from '@/lib/auth/return-path'
import { auth } from '@/lib/firebase/config'

const MIN_PASSWORD = 8

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={input.name} className="mb-2 block text-[15px] font-semibold text-stn-body">
        {label}
      </label>
      <input id={input.name} className="field" {...input} />
    </div>
  )
}

export default function AuthPanel({ mode }: { mode: 'signin' | 'signup' }) {
  const router = useRouter()
  const query = useSearchParams()
  const next = safeReturnPath(query.get('callbackUrl'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const joining = mode === 'signup'

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (failure) {
      setError((failure as Error).message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const finish = (result: Awaited<ReturnType<typeof signIn>>, message: string) => {
    if (!result?.ok || result.error) throw new Error(message)
    router.push(next)
    router.refresh()
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '')

    void run(async () => {
      if (joining) {
        if (value('password').length < MIN_PASSWORD) throw new Error(`Use a password with at least ${MIN_PASSWORD} characters.`)
        if (value('password') !== value('again')) throw new Error('The two passwords do not match.')
        await firebaseAuth.signUp(value('email'), value('password'), value('name'))
        router.push('/auth/signin?message=account-created')
        return
      }
      const result = await signIn('credentials', { email: value('email'), password: value('password'), redirect: false })
      finish(result, 'That email and password do not match an account.')
    })
  }

  const withGoogle = () =>
    run(async () => {
      try {
        const { user } = await signInWithPopup(auth, new GoogleAuthProvider())
        const result = await signIn('credentials', { idToken: await user.getIdToken(), provider: 'google', redirect: false })
        finish(result, 'Google sign-in did not finish. Please try again.')
      } catch (failure) {
        await leaveFirebase(auth).catch(() => undefined)
        throw failure
      }
    })

  return (
    <div className="panel p-7 sm:p-9">
      {query.get('message') === 'account-created' && (
        <p role="status" className="mb-6 rounded-[14px] border border-stn-leaf/40 bg-stn-leaf/10 p-4 text-[15.5px] text-stn-body">
          Your account is ready. Check your email to confirm it, then sign in.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-6 rounded-[14px] border border-stn-ember/50 bg-stn-ember/10 p-4 text-[15.5px] text-stn-body">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-5">
        {joining && <Field label="Your name" name="name" type="text" autoComplete="name" required />}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete={joining ? 'new-password' : 'current-password'} required />
        {joining && <Field label="Password again" name="again" type="password" autoComplete="new-password" required />}
        <button type="submit" className="btn-solid" disabled={busy}>
          {busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <button type="button" className="btn-line mt-3 w-full" disabled={busy} onClick={withGoogle}>
        Continue with Google
      </button>
      <p className="mt-6 text-center text-[15.5px] text-stn-mute">
        {joining ? 'Already have an account? ' : 'New here? '}
        <Link href={joining ? '/auth/signin' : '/auth/signup'} className="font-semibold text-stn-glow underline underline-offset-4">
          {joining ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </div>
  )
}
