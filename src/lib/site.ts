/**
 * Accounts have their own switch, because they also need a sign-in secret and an admin key.
 * Connecting a case list does not turn them on. Without accounts the site still works.
 */
export const ACCOUNTS_ON = process.env.NEXT_PUBLIC_ACCOUNTS_ON === 'true'

export const NAV = [
  { href: '/map', label: 'Case map' },
  { href: '/browse', label: 'Browse cases' },
  { href: '/analysis', label: 'Case summaries' },
  { href: '/about', label: 'About' },
  { href: '/support', label: 'Support' }
]

export const HOTLINES = [
  { label: 'Someone is in danger now', name: '911', href: 'tel:911', urgent: true },
  { label: 'Missing child', name: '1-800-THE-LOST', href: 'tel:18008435678', urgent: false },
  { label: 'FBI tip line', name: '1-800-CALL-FBI', href: 'tel:18002255324', urgent: false }
]
