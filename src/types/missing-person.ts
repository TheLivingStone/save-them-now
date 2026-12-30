export interface MissingPerson {
  id: string | number
  name: string
  date: string
  status: string
  category: string
  reportedMissing: string
  location: string
  latitude?: number
  longitude?: number
  age?: number
  gender?: string
  ethnicity?: string
  description?: string
  circumstances?: string
  photo?: string
  caseNumber?: string
  canonicalCaseId: string
  sourceAuthority: string
  sourceRecordId: string
  sourceUrl: string
  sourceType: MissingPersonSourceType
  sourceLastVerifiedAt: string
  ingestedAt: string
  dedupeKey: string
  verificationStatus: MissingPersonVerificationStatus
  trustTier: MissingPersonTrustTier
  sourceId: string
  city?: string
  county?: string
  state?: string
  dateMissing?: string
  dateReported?: string
  raw?: Record<string, unknown>
}

export type MissingPersonSourceType =
  | 'federal'
  | 'state'
  | 'partner'
  | 'manual'
  | 'curated_dataset'
  | 'sample'

export type MissingPersonVerificationStatus =
  | 'promoted'
  | 'reviewed'
  | 'staging'
  | 'quarantined'
  | 'sample'

export type MissingPersonTrustTier =
  | 'official'
  | 'state'
  | 'partner'
  | 'curated'
  | 'sample'
