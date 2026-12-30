/** True when sign-in is set up. Without it the site still works, with no accounts. */
export const ACCOUNTS_ON = Boolean(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
)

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
