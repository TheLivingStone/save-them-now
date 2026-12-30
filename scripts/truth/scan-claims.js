const { fileExists, formatIssue, readFile } = require('./shared')

const targets = [
  'src/app/page.tsx',
  'src/app/about/page.tsx',
  'src/app/layout.tsx',
  'src/components/KidnappingCounter.tsx',
  'src/components/social/SocialShareOptimizer.tsx',
  'src/components/map/MultiViewMap.tsx'
]

const bannedPhrases = [
  'every 90 seconds',
  'every 33 seconds',
  '965000',
  '965,000',
  'national intelligence layer',
  'Real-time visibility for missing persons cases',
  'Help Find Missing Persons Across America',
  'AI and community power',
  'Children go missing every day',
  'Missing persons reports filed annually in the US',
  'Unidentified remains discovered each year'
]

const issues = []

for (const target of targets) {
  if (!fileExists(target)) {
    issues.push(formatIssue(target, 'target file is missing'))
    continue
  }

  const content = readFile(target)
  for (const phrase of bannedPhrases) {
    if (content.includes(phrase)) {
      issues.push(formatIssue(target, `contains banned claim phrase "${phrase}"`))
    }
  }
}

if (issues.length > 0) {
  console.error('Claims scanner found unsupported public copy:')
  for (const issue of issues) {
    console.error(`- ${issue}`)
  }
  process.exit(1)
}

console.log(`Scanned ${targets.length} public surfaces with no banned claims detected.`)
