import crypto from 'crypto'
import type { MissingPersonData } from '@/lib/firestore/services'
import type { MissingPerson, MissingPersonSourceType, MissingPersonTrustTier, MissingPersonVerificationStatus } from '@/types/missing-person'

const VALID_US_STATE_CODES = new Set([
  'AL', 'AK', 'AS', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DC', 'DE', 'FL', 'GA',
  'GU', 'HI', 'IA', 'ID', 'IL', 'IN', 'KS', 'KY', 'LA', 'MA', 'MD', 'ME',
  'MI', 'MN', 'MO', 'MP', 'MS', 'MT', 'NC', 'ND', 'NE', 'NH', 'NJ', 'NM',
  'NV', 'NY', 'OH', 'OK', 'OR', 'PA', 'PR', 'RI', 'SC', 'SD', 'TN', 'TX',
  'UT', 'VA', 'VI', 'VT', 'WA', 'WI', 'WV', 'WY'
])

interface SourceDefaults {
  sourceAuthority: string
  sourceUrl: string
  sourceType: MissingPersonSourceType
  trustTier: MissingPersonTrustTier
  verificationStatus: MissingPersonVerificationStatus
}

const SOURCE_DEFAULTS: Record<string, SourceDefaults> = {
  amber_alerts: {
    sourceAuthority: 'National Weather Service AMBER Alerts',
    sourceUrl: 'https://api.weather.gov/alerts',
    sourceType: 'federal',
    trustTier: 'official',
    verificationStatus: 'promoted'
  },
  namus: {
    sourceAuthority: 'NamUs',
    sourceUrl: 'https://namus.nij.ojp.gov/',
    sourceType: 'federal',
    trustTier: 'official',
    verificationStatus: 'promoted'
  },
  ncmec: {
    sourceAuthority: 'National Center for Missing & Exploited Children',
    sourceUrl: 'https://www.missingkids.org/',
    sourceType: 'partner',
    trustTier: 'partner',
    verificationStatus: 'promoted'
  },
  florida_fdle: {
    sourceAuthority: 'Florida Department of Law Enforcement',
    sourceUrl: 'https://www.fdle.state.fl.us/MissingPersons',
    sourceType: 'state',
    trustTier: 'state',
    verificationStatus: 'promoted'
  },
  california_doj: {
    sourceAuthority: 'California Department of Justice',
    sourceUrl: 'https://oag.ca.gov/missing',
    sourceType: 'state',
    trustTier: 'state',
    verificationStatus: 'promoted'
  },
  texas_dps: {
    sourceAuthority: 'Texas Department of Public Safety',
    sourceUrl: 'https://www.dps.texas.gov/section/intelligence-counterterrorism/missing-persons',
    sourceType: 'state',
    trustTier: 'state',
    verificationStatus: 'promoted'
  },
  api_create: {
    sourceAuthority: 'Manual public-record entry',
    sourceUrl: 'https://namus.nij.ojp.gov/',
    sourceType: 'manual',
    trustTier: 'curated',
    verificationStatus: 'reviewed'
  },
  sample: {
    sourceAuthority: 'Made-up sample data',
    sourceUrl: '/about#sample-data',
    sourceType: 'sample',
    trustTier: 'sample',
    verificationStatus: 'sample'
  },
  legacy_csv: {
    sourceAuthority: 'NamUs curated export',
    sourceUrl: 'https://namus.nij.ojp.gov/',
    sourceType: 'federal',
    trustTier: 'official',
    verificationStatus: 'reviewed'
  },
  legacy_public_record: {
    sourceAuthority: 'Curated U.S. public-case dataset',
    sourceUrl: 'https://namus.nij.ojp.gov/',
    sourceType: 'curated_dataset',
    trustTier: 'curated',
    verificationStatus: 'reviewed'
  }
}

function getSourceDefaults(sourceId?: string): SourceDefaults {
  return SOURCE_DEFAULTS[sourceId || 'legacy_public_record'] || SOURCE_DEFAULTS.legacy_public_record
}

function slugifySegment(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function normalizeState(state?: string) {
  const normalized = state?.trim().toUpperCase()
  if (!normalized) return undefined
  return VALID_US_STATE_CODES.has(normalized) ? normalized : undefined
}

function parseTimestamp(value: unknown): string | undefined {
  if (!value) return undefined

  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString()
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  const parsed = new Date(String(value))
  if (Number.isNaN(parsed.getTime())) {
    return undefined
  }

  return parsed.toISOString()
}

function parseAge(value: unknown) {
  if (value === null || value === undefined) return undefined

  const digits = String(value).replace(/\D/g, '')
  if (!digits) return undefined

  const age = Number.parseInt(digits, 10)
  return Number.isNaN(age) ? undefined : age
}

function buildLocation(city?: string, county?: string, state?: string) {
  return [city, county, state, 'USA'].filter(Boolean).join(', ')
}

function buildDedupeKey({
  caseNumber,
  sourceAuthority,
  sourceRecordId,
  name,
  city,
  state
}: {
  caseNumber?: string
  sourceAuthority: string
  sourceRecordId: string
  name: string
  city?: string
  state?: string
}) {
  const strongKey = caseNumber || `${sourceAuthority}:${sourceRecordId}`
  if (strongKey) {
    return slugifySegment(strongKey)
  }

  return slugifySegment([name, city, state].filter(Boolean).join('-'))
}

function buildCanonicalCaseId({
  sourceAuthority,
  sourceRecordId,
  dedupeKey
}: {
  sourceAuthority: string
  sourceRecordId: string
  dedupeKey: string
}) {
  const digest = crypto
    .createHash('sha1')
    .update(`${sourceAuthority}:${sourceRecordId}:${dedupeKey}`)
    .digest('hex')
    .slice(0, 16)

  return `case-${digest}`
}

function coerceId(value: unknown, fallback: string) {
  if (typeof value === 'string' || typeof value === 'number') return value
  return fallback
}

function deriveCategory(age?: number, category?: string) {
  if (category) return category
  if (age === undefined) return 'Missing Adults'
  return age < 18 ? 'Missing Children' : 'Missing Adults'
}

function deriveSourceRecordId(raw: Record<string, unknown>, fallback: string) {
  const candidates = [
    raw.sourceRecordId,
    raw.caseNumber,
    raw.case_number,
    raw.id
  ]

  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && String(candidate).trim()) {
      return String(candidate).trim()
    }
  }

  return fallback
}

function buildPublicRecordBase({
  raw,
  id,
  name,
  city,
  county,
  state,
  caseNumber,
  dateMissing,
  dateReported,
  location,
  latitude,
  longitude,
  status,
  category,
  age,
  gender,
  ethnicity,
  description,
  circumstances,
  photo,
  sourceId,
  sourceRecordId,
  sourceUrl,
  sourceAuthority,
  sourceType,
  sourceLastVerifiedAt,
  ingestedAt,
  verificationStatus,
  trustTier
}: {
  raw: Record<string, unknown>
  id: string | number
  name: string
  city?: string
  county?: string
  state?: string
  caseNumber?: string
  dateMissing?: string
  dateReported?: string
  location: string
  latitude?: number
  longitude?: number
  status: string
  category: string
  age?: number
  gender?: string
  ethnicity?: string
  description?: string
  circumstances?: string
  photo?: string
  sourceId: string
  sourceRecordId: string
  sourceUrl: string
  sourceAuthority: string
  sourceType: MissingPersonSourceType
  sourceLastVerifiedAt: string
  ingestedAt: string
  verificationStatus: MissingPersonVerificationStatus
  trustTier: MissingPersonTrustTier
}): MissingPerson {
  const dedupeKey = buildDedupeKey({
    caseNumber,
    sourceAuthority,
    sourceRecordId,
    name,
    city,
    state
  })
  const canonicalCaseId = buildCanonicalCaseId({ sourceAuthority, sourceRecordId, dedupeKey })

  return {
    id,
    name,
    date: dateMissing || dateReported || '',
    status,
    category,
    reportedMissing: dateMissing || dateReported ? `Reported Missing ${dateMissing || dateReported}` : 'Reported Missing date unavailable',
    location,
    latitude,
    longitude,
    age,
    gender,
    ethnicity,
    description,
    circumstances,
    photo,
    caseNumber,
    canonicalCaseId,
    sourceAuthority,
    sourceRecordId,
    sourceUrl,
    sourceType,
    sourceLastVerifiedAt,
    ingestedAt,
    dedupeKey,
    verificationStatus,
    trustTier,
    sourceId,
    city,
    county,
    state,
    dateMissing,
    dateReported,
    raw
  }
}

export function isPublicMissingPersonEligible(record: MissingPerson) {
  if (!record.name.trim()) return false
  if (!record.sourceAuthority.trim()) return false
  if (!record.sourceRecordId.trim()) return false
  if (!record.sourceUrl.trim()) return false
  if (!record.sourceLastVerifiedAt.trim()) return false
  if (!record.ingestedAt.trim()) return false
  if (!record.canonicalCaseId.trim()) return false
  if (!record.dedupeKey.trim()) return false
  if (record.state && !VALID_US_STATE_CODES.has(record.state)) return false
  return true
}

export function mapCsvRowToPublicMissingPerson(
  row: Record<string, unknown>,
  index: number,
  geocache: Record<string, { lat: number; lon: number }>
): MissingPerson | null {
  const caseNumber = String(row['Case Number'] || '').trim().replace(/"/g, '')
  const firstName = String(row['Legal First Name'] || '').trim()
  const lastName = String(row['Legal Last Name'] || '').trim()
  const city = String(row['City'] || '').trim() || undefined
  const county = String(row['County'] || '').trim() || undefined
  const state = normalizeState(String(row['State'] || ''))
  const name = [firstName, lastName].filter(Boolean).join(' ').trim()
  const age = parseAge(row['Missing Age'])
  const location = buildLocation(city, county, state)
  // Sample cases must never look like they came from a real source
  const sourceId = caseNumber.startsWith('SAMPLE-') ? 'sample' : 'legacy_csv'
  const sourceDefaults = getSourceDefaults(sourceId)
  const sourceRecordId = caseNumber || `csv-row-${index + 1}`
  const sourceLastVerifiedAt = parseTimestamp(row['Date Modified']) || new Date().toISOString()
  const ingestedAt = sourceLastVerifiedAt

  if (!name || !state) {
    return null
  }

  const cacheKey = city && state ? `${city},${state}`.toLowerCase() : ''
  const latitude = cacheKey && geocache[cacheKey] ? geocache[cacheKey].lat : undefined
  const longitude = cacheKey && geocache[cacheKey] ? geocache[cacheKey].lon : undefined

  return buildPublicRecordBase({
    raw: row,
    id: index + 1,
    name,
    city,
    county,
    state,
    caseNumber,
    dateMissing: String(row['DLC'] || '').trim() || undefined,
    dateReported: String(row['Date Reported'] || row['Date Modified'] || '').trim() || undefined,
    location,
    latitude,
    longitude,
    status: String(row['Status'] || '').trim() || 'Active',
    category: deriveCategory(age, String(row['Category'] || '').trim() || undefined),
    age,
    gender: String(row['Biological Sex'] || '').trim() || undefined,
    ethnicity: String(row['Race / Ethnicity'] || '').trim() || undefined,
    description: caseNumber ? `Case #${caseNumber} from ${city || 'unknown city'}, ${state}` : undefined,
    circumstances: String(row['Circumstances'] || '').trim() || undefined,
    sourceId,
    sourceRecordId,
    sourceUrl: sourceDefaults.sourceUrl,
    sourceAuthority: sourceDefaults.sourceAuthority,
    sourceType: sourceDefaults.sourceType,
    sourceLastVerifiedAt,
    ingestedAt,
    verificationStatus: sourceDefaults.verificationStatus,
    trustTier: sourceDefaults.trustTier
  })
}

export function mapFirestoreRecordToPublicMissingPerson(rawRecord: Record<string, unknown>): MissingPerson | null {
  const sourceId = String(rawRecord.sourceId || rawRecord.source || 'legacy_public_record').trim()
  const sourceDefaults = getSourceDefaults(sourceId)
  const city = String(rawRecord.city || '').trim() || undefined
  const county = String(rawRecord.county || '').trim() || undefined
  const state = normalizeState(String(rawRecord.state || ''))
  const location = String(rawRecord.location || '').trim() || buildLocation(city, county, state)
  const name = String(rawRecord.name || '').trim()
  const sourceRecordId = deriveSourceRecordId(rawRecord, String(rawRecord.id || rawRecord.caseNumber || 'legacy-record'))
  const sourceLastVerifiedAt =
    parseTimestamp(rawRecord.sourceLastVerifiedAt || rawRecord.lastVerified || rawRecord.updatedAt || rawRecord.dateReported || rawRecord.dateMissing) ||
    new Date().toISOString()
  const ingestedAt =
    parseTimestamp(rawRecord.ingestedAt || rawRecord.createdAt || rawRecord.updatedAt) ||
    sourceLastVerifiedAt

  if (!name) {
    return null
  }

  const record = buildPublicRecordBase({
    raw: rawRecord,
    id: coerceId(rawRecord.id, sourceRecordId),
    name,
    city,
    county,
    state,
    caseNumber: String(rawRecord.caseNumber || '').trim() || undefined,
    dateMissing: String(rawRecord.dateMissing || '').trim() || undefined,
    dateReported: String(rawRecord.dateReported || '').trim() || undefined,
    location,
    latitude: typeof rawRecord.latitude === 'number' ? rawRecord.latitude : undefined,
    longitude: typeof rawRecord.longitude === 'number' ? rawRecord.longitude : undefined,
    status: String(rawRecord.status || 'Active'),
    category: deriveCategory(parseAge(rawRecord.age), String(rawRecord.category || '').trim() || undefined),
    age: parseAge(rawRecord.age),
    gender: String(rawRecord.gender || '').trim() || undefined,
    ethnicity: String(rawRecord.ethnicity || '').trim() || undefined,
    description: String(rawRecord.description || '').trim() || undefined,
    circumstances: String(rawRecord.circumstances || '').trim() || undefined,
    photo: String(rawRecord.photo || '').trim() || undefined,
    sourceId,
    sourceRecordId,
    sourceUrl: String(rawRecord.sourceUrl || sourceDefaults.sourceUrl),
    sourceAuthority: String(rawRecord.sourceAuthority || sourceDefaults.sourceAuthority),
    sourceType: (rawRecord.sourceType as MissingPersonSourceType) || sourceDefaults.sourceType,
    sourceLastVerifiedAt,
    ingestedAt,
    verificationStatus: (rawRecord.verificationStatus as MissingPersonVerificationStatus) || sourceDefaults.verificationStatus,
    trustTier: (rawRecord.trustTier as MissingPersonTrustTier) || sourceDefaults.trustTier
  })

  return isPublicMissingPersonEligible(record) ? record : null
}

export function buildCanonicalMissingPersonDataFromStagedRecord(input: {
  sourceId: string
  sourceRecordId?: string
  collectedAt?: unknown
  data: Record<string, unknown>
}): MissingPersonData | null {
  const sourceDefaults = getSourceDefaults(input.sourceId)
  const data = input.data
  const name = String(data.name || `${String(data.firstName || '').trim()} ${String(data.lastName || '').trim()}`).trim()
  const city = String(data.city || '').trim() || undefined
  const county = String(data.county || '').trim() || undefined
  const state = normalizeState(String(data.state || ''))
  const age = parseAge(data.age)
  const category = deriveCategory(age, String(data.category || '').trim() || undefined)
  const caseNumber = String(data.caseNumber || '').trim() || undefined
  const sourceRecordId = input.sourceRecordId || deriveSourceRecordId(data, caseNumber || input.sourceId)
  const sourceLastVerifiedAt =
    parseTimestamp(data.sourceLastVerifiedAt || data.lastVerified || input.collectedAt || data.dateReported || data.dateMissing) ||
    new Date().toISOString()
  const ingestedAt = parseTimestamp(input.collectedAt) || new Date().toISOString()
  const location = String(data.location || '').trim() || buildLocation(city, county, state)
  const dedupeKey = buildDedupeKey({
    caseNumber,
    sourceAuthority: sourceDefaults.sourceAuthority,
    sourceRecordId,
    name,
    city,
    state
  })
  const canonicalCaseId = buildCanonicalCaseId({
    sourceAuthority: sourceDefaults.sourceAuthority,
    sourceRecordId,
    dedupeKey
  })

  const publicRecord: MissingPersonData = {
    canonicalCaseId,
    caseNumber,
    name,
    age,
    gender: String(data.gender || '').trim() || undefined,
    ethnicity: String(data.ethnicity || '').trim() || undefined,
    city,
    county,
    state,
    location,
    latitude: typeof data.latitude === 'number' ? data.latitude : undefined,
    longitude: typeof data.longitude === 'number' ? data.longitude : undefined,
    dateMissing: String(data.dateMissing || '').trim() || undefined,
    dateReported: String(data.dateReported || data.dateMissing || '').trim() || undefined,
    status: String(data.status || 'Active'),
    category,
    description: String(data.description || '').trim() || undefined,
    circumstances: String(data.circumstances || '').trim() || undefined,
    photo: String(data.photo || '').trim() || undefined,
    source: input.sourceId,
    sourceId: input.sourceId,
    sourceAuthority: sourceDefaults.sourceAuthority,
    sourceRecordId,
    sourceUrl: String(data.sourceUrl || sourceDefaults.sourceUrl),
    sourceType: sourceDefaults.sourceType,
    sourceLastVerifiedAt,
    ingestedAt,
    dedupeKey,
    verificationStatus: sourceDefaults.verificationStatus,
    trustTier: sourceDefaults.trustTier
  }

  if (!publicRecord.name || !publicRecord.sourceRecordId || !publicRecord.sourceAuthority || !publicRecord.sourceUrl) {
    return null
  }

  if (publicRecord.state && !VALID_US_STATE_CODES.has(publicRecord.state)) {
    return null
  }

  return publicRecord
}
