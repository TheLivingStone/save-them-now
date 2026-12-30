import registry from './stat-registry.json'

export type TruthEvidenceClass =
  | 'national_headline_statistics'
  | 'case_level_public_feeds'
  | 'historical_context'

export interface TruthSource {
  sourceId: string
  sourceName: string
  publisher: string
  sourceUrl: string
  publicationDate: string
  scope: string
  evidenceClass: TruthEvidenceClass
}

export interface TruthStat {
  statId: string
  label: string
  value: number
  displayValue: string
  asOfDate: string
  scope: string
  definition: string
  sourceId: string
  allowedSurfaces: string[]
}

interface TruthRegistry {
  sources: TruthSource[]
  stats: TruthStat[]
}

const truthRegistry = registry as TruthRegistry
const sourceIndex = new Map(truthRegistry.sources.map((source) => [source.sourceId, source]))

export const TRUTH_STAT_REGISTRY = truthRegistry

export function getTruthStat(statId: string) {
  const stat = truthRegistry.stats.find((entry) => entry.statId === statId)
  if (!stat) {
    throw new Error(`Truth stat "${statId}" is not defined in the registry`)
  }

  const source = sourceIndex.get(stat.sourceId)
  if (!source) {
    throw new Error(`Truth source "${stat.sourceId}" is not defined in the registry`)
  }

  return {
    ...stat,
    source
  }
}

export function getTruthStatsForSurface(surface: string) {
  return truthRegistry.stats
    .filter((stat) => stat.allowedSurfaces.includes(surface))
    .map((stat) => ({
      ...stat,
      source: sourceIndex.get(stat.sourceId)!
    }))
}

export const HOMEPAGE_STAT_IDS = [
  'ncic_missing_entries_2025',
  'ncic_active_records_2025',
  'ncic_juvenile_entries_2025'
] as const

export function getHomepageTruthStats() {
  return HOMEPAGE_STAT_IDS.map((statId) => getTruthStat(statId))
}
