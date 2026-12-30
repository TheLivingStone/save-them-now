const { fileExists, formatIssue, readFile } = require('./shared')

const fileChecks = [
  {
    target: 'src/lib/missing-persons/canonical.ts',
    requiredTokens: [
      'sourceLastVerifiedAt',
      'ingestedAt',
      'verificationStatus',
      'trustTier'
    ]
  },
  {
    target: 'src/app/api/missing-persons/route.ts',
    requiredTokens: [
      'mapCsvRowToPublicMissingPerson',
      'mapFirestoreRecordToPublicMissingPerson',
      'isPublicMissingPersonEligible'
    ]
  },
  {
    target: 'src/lib/firestore/services.ts',
    requiredTokens: [
      'sourceLastVerifiedAt',
      'ingestedAt',
      'verificationStatus',
      'trustTier'
    ]
  }
]

const issues = []

for (const { target, requiredTokens } of fileChecks) {
  if (!fileExists(target)) {
    issues.push(formatIssue(target, 'target file is missing'))
    continue
  }

  const content = readFile(target)
  for (const token of requiredTokens) {
    if (!content.includes(token)) {
      issues.push(formatIssue(target, `missing freshness/provenance token "${token}"`))
    }
  }
}

if (issues.length > 0) {
  console.error('Freshness auditor found missing provenance wiring:')
  for (const issue of issues) {
    console.error(`- ${issue}`)
  }
  process.exit(1)
}

console.log(`Verified freshness/provenance wiring across ${fileChecks.length} public-data files.`)
