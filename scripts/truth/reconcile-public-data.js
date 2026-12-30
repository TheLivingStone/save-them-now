const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { parse } = require('csv-parse/sync')
const { repoRoot } = require('./shared')

const csvPath = path.join(repoRoot, 'missing-persons.csv')
const dbPath = path.join(repoRoot, 'database', 'app.db')
const issues = []

const csvContent = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '')
const rows = parse(csvContent, {
  columns: true,
  skip_empty_lines: true,
  trim: true
})

const duplicateCaseNumbers = new Map()
for (const row of rows) {
  const caseNumber = String(row['Case Number'] || '').trim()
  if (!caseNumber) continue
  duplicateCaseNumbers.set(caseNumber, (duplicateCaseNumbers.get(caseNumber) || 0) + 1)
}

const duplicateCount = Array.from(duplicateCaseNumbers.values()).filter((count) => count > 1).length
const missingNameRows = rows.filter((row) => {
  return !String(row['Legal First Name'] || '').trim() && !String(row['Legal Last Name'] || '').trim()
}).length

if (missingNameRows > 0) {
  issues.push(`CSV fallback contains ${missingNameRows} rows with blank names`)
}

if (duplicateCount > 0) {
  issues.push(`CSV fallback contains ${duplicateCount} duplicate case numbers`)
}

// The staging database is never in the repository, so check it only when it is there
const hasDatabase = fs.existsSync(dbPath)
const blankEnhancedNames = !hasDatabase ? 0 : Number.parseInt(
  execFileSync(
    'sqlite3',
    [
      dbPath,
      "select count(*) from missing_persons_enhanced where name is null or trim(name) = '';"
    ],
    { encoding: 'utf8' }
  ).trim(),
  10
)

if (blankEnhancedNames > 0) {
  issues.push(`SQLite staging table contains ${blankEnhancedNames} rows with blank names`)
}

if (issues.length > 0) {
  console.error('Public-data reconciliation failed:')
  for (const issue of issues) {
    console.error(`- ${issue}`)
  }
  process.exit(1)
}

console.log(`Reconciled ${rows.length} CSV records${hasDatabase ? ' and verified SQLite staging names' : ' (no staging database here, so it was not checked)'}.`)
