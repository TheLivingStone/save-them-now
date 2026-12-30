import { promises as fs } from 'fs'
import path from 'path'
import { cache } from 'react'
import { parse } from 'csv-parse/sync'
import { loadGeocache } from '@/lib/geocoding/enhanced-geocoding'
import { readAge } from '@/lib/missing-persons/age'
import {
  isPublicMissingPersonEligible,
  mapCsvRowToPublicMissingPerson,
  mapFirestoreRecordToPublicMissingPerson
} from '@/lib/missing-persons/canonical'
import type { MissingPerson } from '@/types/missing-person'
import { daysBetween, toDay } from './format'
import type { CaseCategory, CaseRecord, CaseStatus } from './types'

/** With no database set up, the site is a demonstration that shows made-up cases. */
export const IS_DEMO = !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID

export interface CaseList {
  cases: CaseRecord[]
  /** True when a real database is set up but could not be read */
  failed: boolean
}

function toStatus(value: string): CaseStatus {
  const text = value.toLowerCase()
  if (/resolved|found|located|closed/.test(text)) return 'Resolved'
  if (text.includes('cold')) return 'Cold case'
  return 'Active'
}

function toCategory(value: string, age?: number): CaseCategory {
  if (/veteran/i.test(value)) return 'Veteran'
  if (/endangered/i.test(value)) return 'Endangered'
  if (/child/i.test(value) || (age !== undefined && age < 18)) return 'Child'
  return 'Adult'
}

function toCase(record: MissingPerson, today: string): CaseRecord {
  const isSample = record.sourceId === 'sample'
  const raw = record.raw ?? {}
  const extra = (...keys: string[]) => {
    for (const key of keys) {
      const value = String(raw[key] ?? '').trim()
      if (value) return value
    }
    return undefined
  }
  const lastContact = toDay(record.dateMissing)
  const words = record.name.split(/\s+/)

  return {
    id: record.dedupeKey.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    caseNumber: record.caseNumber ?? record.sourceRecordId,
    name: record.name,
    initials: isSample ? record.sourceRecordId.slice(-2) : `${words[0]?.[0] ?? ''}${words.length > 1 ? words[words.length - 1][0] : ''}`,
    isSample,
    status: toStatus(record.status),
    category: toCategory(record.category, record.age),
    place: [record.city, record.state].filter(Boolean).join(', ') || 'Place not recorded',
    city: record.city,
    state: record.state,
    lat: record.latitude,
    lon: record.longitude,
    age: record.age,
    ageText: readAge(extra('Missing Age', 'age') ?? record.age).text,
    sex: record.gender,
    ethnicity: record.ethnicity,
    height: extra('Height', 'height'),
    weight: extra('Weight', 'weight'),
    hair: extra('Hair', 'hair'),
    eyes: extra('Eyes', 'eyes'),
    photo: record.photo,
    circumstances: record.circumstances,
    agency: extra('Agency', 'agency'),
    agencyPhone: extra('Agency Phone', 'agencyPhone'),
    lastContact,
    reported: toDay(record.dateReported),
    updated: toDay(extra('Date Modified')) ?? toDay(record.sourceLastVerifiedAt),
    daysMissing: lastContact ? daysBetween(lastContact, today) : undefined,
    sourceName: record.sourceAuthority,
    sourceUrl: record.sourceUrl
  }
}

async function readSampleFile(): Promise<MissingPerson[]> {
  const [text, places] = await Promise.all([
    fs.readFile(path.join(process.cwd(), 'missing-persons.csv'), 'utf-8'),
    loadGeocache()
  ])
  const rows: Record<string, unknown>[] = parse(text, { bom: true, columns: true, skip_empty_lines: true, trim: true })
  return rows
    .map((row, index) => mapCsvRowToPublicMissingPerson(row, index, places))
    .filter((record): record is MissingPerson => record !== null && isPublicMissingPersonEligible(record))
}

async function readDatabase(): Promise<MissingPerson[]> {
  const { missingPersonsService } = await import('@/lib/firestore/services')
  const result = await missingPersonsService.getAll()
  return result.data
    .map((record: any) => mapFirestoreRecordToPublicMissingPerson(record))
    .filter((record: MissingPerson | null): record is MissingPerson => record !== null)
}

const KEEP_MS = 60 * 60 * 1000
const store = globalThis as typeof globalThis & { stnRecords?: { at: number; records: Promise<MissingPerson[]> } }

/** A database read costs one charge per case, so one answer is shared by everyone for an hour. */
function readDatabaseOncePerHour() {
  if (!store.stnRecords || Date.now() - store.stnRecords.at > KEEP_MS) {
    const records = readDatabase()
    store.stnRecords = { at: Date.now(), records }
    records.catch(() => {
      store.stnRecords = undefined // Try again on the next visit
    })
  }
  return store.stnRecords.records
}

/** Every case the pages may show. Runs once per page request. */
export const loadCases = cache(async (): Promise<CaseList> => {
  const today = new Date().toISOString().slice(0, 10)
  try {
    const records = IS_DEMO ? await readSampleFile() : await readDatabaseOncePerHour()
    return { cases: records.map((record) => toCase(record, today)), failed: false }
  } catch (error) {
    // Show no cases rather than made-up ones when the real database is down
    console.error('Could not load cases:', error)
    return { cases: [], failed: true }
  }
})

export async function loadCase(id: string) {
  const { cases } = await loadCases()
  return cases.find((record) => record.id === id)
}
