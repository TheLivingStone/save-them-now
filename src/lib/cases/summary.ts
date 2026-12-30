import { formatDay, formatDuration } from './format.ts'
import type { CaseRecord } from './types.ts'

/**
 * Builds a plain summary from the record's own fields, using fixed rules.
 * It never guesses: a blank field is left out here and listed by findGaps instead.
 */
export function summarise(record: CaseRecord): string[] {
  const lines: string[] = []

  const who = record.age === undefined ? record.name : `${record.name}, ${record.age},`
  const when = record.lastContact ? ` on ${formatDay(record.lastContact)}` : ''
  lines.push(`${who} was last in contact${when} in ${record.place}.`)

  if (record.circumstances) lines.push(record.circumstances)

  const looks = [
    record.sex?.toLowerCase(),
    record.ethnicity,
    record.height,
    record.weight,
    record.hair && `${record.hair.toLowerCase()} hair`,
    record.eyes && `${record.eyes.toLowerCase()} eyes`
  ].filter(Boolean)
  if (looks.length) lines.push(`The record describes: ${looks.join(', ')}.`)

  const holder = record.agency ? `${record.agency} holds the case under ${record.caseNumber}` : `The case number is ${record.caseNumber}`
  const open =
    record.status !== 'Resolved' && record.daysMissing !== undefined
      ? ` It has been ${formatDuration(record.daysMissing)} since last contact.`
      : ''
  lines.push(`${holder}. It is marked ${record.status.toLowerCase()}.${open}`)

  return lines
}

const CHECKS: Array<[keyof CaseRecord, string]> = [
  ['photo', 'There is no photo.'],
  ['circumstances', 'It does not say what happened.'],
  ['lastContact', 'There is no date of last contact.'],
  ['height', 'Height is not given.'],
  ['weight', 'Weight is not given.'],
  ['hair', 'Hair colour is not given.'],
  ['eyes', 'Eye colour is not given.'],
  ['agency', 'It does not name the agency that holds the case.'],
  ['agencyPhone', 'There is no phone number for the agency.']
]

export function findGaps(record: CaseRecord): string[] {
  return CHECKS.filter(([field]) => record[field] === undefined || record[field] === '').map(([, message]) => message)
}

export interface TimelineEntry {
  day: string
  title: string
  body: string
}

/** Only dates that are in the record. Nothing is worked out or filled in. */
export function timeline(record: CaseRecord): TimelineEntry[] {
  const entries: Array<TimelineEntry | false | undefined> = [
    record.lastContact && {
      day: record.lastContact,
      title: 'Last known contact',
      body: record.circumstances ?? 'The record does not say what happened.'
    } as TimelineEntry,
    record.reported && {
      day: record.reported,
      title: 'Reported missing',
      body: record.agency ? `Report held by ${record.agency}.` : 'The record does not name the agency.'
    } as TimelineEntry,
    record.updated && {
      day: record.updated,
      title: record.status === 'Resolved' ? 'Marked resolved' : 'Record last updated',
      body: `Status: ${record.status}. Source: ${record.sourceName}.`
    } as TimelineEntry
  ].map((entry) => entry || undefined)

  return entries.filter((entry): entry is TimelineEntry => Boolean(entry)).sort((a, b) => a.day.localeCompare(b.day))
}
