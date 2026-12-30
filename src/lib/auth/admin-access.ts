import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authConfig } from './auth-config'

function getConfiguredAdminEmails(): string[] {
  const values = [
    process.env.ADMIN_EMAIL,
    process.env.ADMIN_EMAILS
  ]

  return values
    .filter(Boolean)
    .flatMap((value) => String(value).split(','))
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

export async function requireAdminApiAccess() {
  // No admin list means nobody gets in, so there is no need to look for a session
  const adminEmails = getConfiguredAdminEmails()

  if (adminEmails.length === 0) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Admin access is not configured' },
        { status: 503 }
      )
    }
  }

  const session = await getServerSession(authConfig)
  const email = session?.user?.email?.toLowerCase()

  if (!session?.user || !email) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
  }

  if (!adminEmails.includes(email)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }
  }

  return {
    ok: true as const,
    session,
    email
  }
}
