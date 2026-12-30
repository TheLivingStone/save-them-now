import type { CaseRecord } from './types.ts'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY_MS = 86_400_000

/** Turns 03/14/2019 or an ISO date into 2019-03-14. Returns undefined for anything else. */
export function toDay(value?: string): string | undefined {
  if (!value) return undefined
  const us = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  const iso = us
    ? `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`
    : value.trim().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined
  const time = Date.parse(`${iso}T00:00:00Z`)
  // Date.parse rolls 02/30 over into March, so check that the day survived
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== iso) return undefined
  return iso
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

export function formatDay(day?: string) {
  if (!day) return 'Not recorded'
  const [year, month, date] = day.split('-').map(Number)
  return `${date} ${MONTHS[month - 1]} ${year}`
}

export function formatDuration(days?: number) {
  if (days === undefined || days < 0) return 'Not known'
  if (days === 1) return '1 day'
  if (days < 365) return `${days} days`
  const years = Math.floor(days / 365)
  const rest = days % 365
  return `${years} yr${rest ? ` ${rest} d` : ''}`
}

export function ageAndSex(record: Pick<CaseRecord, 'age' | 'sex'>) {
  const parts = [record.age === undefined ? undefined : `Age ${record.age}`, record.sex]
  return parts.filter(Boolean).join(' · ') || 'Age and sex not recorded'
}

/** A resolved case is no longer missing, so it must not show a running count. */
export function missingLabel(record: Pick<CaseRecord, 'status' | 'daysMissing'>) {
  if (record.status === 'Resolved') return 'No longer missing'
  return record.daysMissing === undefined ? 'Date not known' : `${formatDuration(record.daysMissing)} missing`
}
