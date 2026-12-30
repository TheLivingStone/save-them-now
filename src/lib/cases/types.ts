export const CASE_STATUSES = ['Active', 'Cold case', 'Resolved'] as const
export const CASE_CATEGORIES = ['Child', 'Adult', 'Veteran', 'Endangered'] as const

export type CaseStatus = (typeof CASE_STATUSES)[number]
export type CaseCategory = (typeof CASE_CATEGORIES)[number]

/** One case, shaped for the pages. Anything the record leaves out stays undefined. */
export interface CaseRecord {
  id: string
  caseNumber: string
  name: string
  initials: string
  isSample: boolean
  status: CaseStatus
  category: CaseCategory
  place: string
  city?: string
  state?: string
  lat?: number
  lon?: number
  /** Whole years, used for sorting and filters */
  age?: number
  /** The age as it should be read, such as "25 to 39" */
  ageText?: string
  sex?: string
  ethnicity?: string
  height?: string
  weight?: string
  hair?: string
  eyes?: string
  photo?: string
  circumstances?: string
  agency?: string
  agencyPhone?: string
  /** Dates are plain YYYY-MM-DD */
  lastContact?: string
  reported?: string
  updated?: string
  /** Whole days since last contact, counted on the day the page was made */
  daysMissing?: number
  sourceName: string
  sourceUrl: string
}

export const STATUS_COLOR: Record<CaseStatus, string> = {
  Active: '#E2603C',
  'Cold case': '#D9A441',
  Resolved: '#6FA88A'
}

/** The part of a case that lists and maps need. Keeps pages with many cases light. */
export type CaseCardData = Pick<
  CaseRecord,
  | 'id' | 'caseNumber' | 'name' | 'initials' | 'status' | 'category' | 'place' | 'city' | 'state' | 'lat' | 'lon'
  | 'ageText' | 'sex' | 'photo' | 'agency' | 'lastContact' | 'updated' | 'daysMissing'
>

export function toCard(record: CaseRecord): CaseCardData {
  const { id, caseNumber, name, initials, status, category, place, city, state, lat, lon } = record
  const { ageText, sex, photo, agency, lastContact, updated, daysMissing } = record
  return {
    id, caseNumber, name, initials, status, category, place, city, state, lat, lon,
    ageText, sex, photo, agency, lastContact, updated, daysMissing
  }
}
