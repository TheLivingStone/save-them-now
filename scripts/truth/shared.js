const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '..', '..')
const statRegistryPath = path.join(repoRoot, 'src', 'lib', 'truth', 'stat-registry.json')

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function fileExists(relativePath) {
  return fs.existsSync(path.join(repoRoot, relativePath))
}

function readFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8')
}

function formatIssue(relativePath, message) {
  return `${relativePath}: ${message}`
}

module.exports = {
  fileExists,
  formatIssue,
  readFile,
  readJson,
  repoRoot,
  statRegistryPath
}
