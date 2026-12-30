const { readJson, statRegistryPath } = require('./shared')

const registry = readJson(statRegistryPath)
const issues = []

const requiredSourceFields = [
  'sourceId',
  'sourceName',
  'publisher',
  'sourceUrl',
  'publicationDate',
  'scope',
  'evidenceClass'
]

const requiredStatFields = [
  'statId',
  'label',
  'value',
  'displayValue',
  'asOfDate',
  'scope',
  'definition',
  'sourceId',
  'allowedSurfaces'
]

const sourceIds = new Set()

for (const source of registry.sources || []) {
  for (const field of requiredSourceFields) {
    if (!source[field]) {
      issues.push(`source "${source.sourceId || 'unknown'}" is missing required field "${field}"`)
    }
  }

  if (sourceIds.has(source.sourceId)) {
    issues.push(`duplicate sourceId "${source.sourceId}"`)
  }

  sourceIds.add(source.sourceId)
}

for (const stat of registry.stats || []) {
  for (const field of requiredStatFields) {
    if (stat[field] === undefined || stat[field] === null || stat[field] === '') {
      issues.push(`stat "${stat.statId || 'unknown'}" is missing required field "${field}"`)
    }
  }

  if (!Array.isArray(stat.allowedSurfaces) || stat.allowedSurfaces.length === 0) {
    issues.push(`stat "${stat.statId}" must declare at least one allowed surface`)
  }

  if (!sourceIds.has(stat.sourceId)) {
    issues.push(`stat "${stat.statId}" references unknown sourceId "${stat.sourceId}"`)
  }
}

if (issues.length > 0) {
  console.error('Truth stat registry validation failed:')
  for (const issue of issues) {
    console.error(`- ${issue}`)
  }
  process.exit(1)
}

console.log(`Validated ${registry.sources.length} sources and ${registry.stats.length} truth stats.`)
