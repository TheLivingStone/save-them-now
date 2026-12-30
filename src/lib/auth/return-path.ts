/** Where to go after sign-in. Only pages on this site are allowed, so a link cannot send someone elsewhere. */
export function safeReturnPath(value: string | null, fallback = '/dashboard') {
  if (!value || !value.startsWith('/')) return fallback
  try {
    const url = new URL(value, 'https://this-site.invalid')
    return url.origin === 'https://this-site.invalid' ? url.pathname + url.search : fallback
  } catch {
    return fallback
  }
}
