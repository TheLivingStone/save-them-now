const { spawnSync } = require('child_process')
const path = require('path')

const repoRoot = path.resolve(__dirname, '..', '..')
const scripts = [
  'scripts/truth/validate-stat-registry.js',
  'scripts/truth/scan-claims.js',
  'scripts/truth/reconcile-public-data.js',
  'scripts/truth/check-source-freshness.js'
]

for (const script of scripts) {
  const result = spawnSync(process.execPath, [script], {
    cwd: repoRoot,
    stdio: 'inherit'
  })

  if (result.status !== 0) {
    process.exit(result.status || 1)
  }
}

console.log('Public truth gate passed.')
