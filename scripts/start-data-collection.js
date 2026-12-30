#!/usr/bin/env node

/**
 * Standalone Data Collection Service
 *
 * This script starts the data collection scheduler independently
 * Can be run directly with Node.js or via process managers like PM2
 *
 * Usage:
 *   node scripts/start-data-collection.js
 *   pm2 start scripts/start-data-collection.js --name "data-collector"
 */

require('dotenv').config({ path: '.env.local' })

// Dynamic import for ES modules in Next.js environment
async function startCollector() {
  console.log('╔════════════════════════════════════════════════════════════╗')
  console.log('║        SaveThemNow.Jesus Data Collection Service          ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  console.log('🚀 Initializing data collection service...')
  console.log(`📅 Start time: ${new Date().toISOString()}\n`)

  try {
    // Import the scheduler service
    // Note: This requires TypeScript compilation or ts-node
    const { schedulerService } = await import('../src/lib/scheduler/SchedulerService.js')

    console.log('✅ Scheduler service loaded\n')

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\n\n🛑 Received SIGINT signal - shutting down gracefully...')
      await schedulerService.stop()
      console.log('✅ Scheduler stopped')
      process.exit(0)
    })

    process.on('SIGTERM', async () => {
      console.log('\n\n🛑 Received SIGTERM signal - shutting down gracefully...')
      await schedulerService.stop()
      console.log('✅ Scheduler stopped')
      process.exit(0)
    })

    // Start the scheduler
    await schedulerService.start()

    console.log('\n✅ Data collection service is now running!')
    console.log('📊 Press Ctrl+C to stop the service\n')

    // Log status every 10 minutes
    setInterval(() => {
      const stats = schedulerService.getStatistics()
      console.log('\n' + '═'.repeat(60))
      console.log(`📊 Status Update: ${new Date().toLocaleString()}`)
      console.log('═'.repeat(60))
      console.log(`Running: ${stats.isRunning ? '✅ YES' : '❌ NO'}`)
      console.log(`Total Runs: ${stats.totalRuns}`)
      console.log(`Successful: ${stats.successfulRuns}`)
      console.log(`Failed: ${stats.failedRuns}`)
      console.log(`Success Rate: ${stats.successRate}`)
      console.log(`Last Success: ${stats.lastSuccessfulRun ? stats.lastSuccessfulRun.toLocaleString() : 'Never'}`)
      console.log(`Active Intervals: ${stats.activeIntervals.join(', ')}`)
      console.log('═'.repeat(60) + '\n')
    }, 10 * 60 * 1000) // Every 10 minutes

    // Keep the process alive
    process.stdin.resume()

  } catch (error) {
    console.error('\n❌ Fatal error starting data collection service:')
    console.error(error)
    console.error('\n💡 Troubleshooting:')
    console.error('  1. Make sure you have built the Next.js app: npm run build')
    console.error('  2. Check that Firebase credentials are configured in .env.local')
    console.error('  3. Verify database connection is working')
    console.error('  4. Consider using the API endpoint instead: POST /api/admin/scheduler/start\n')
    process.exit(1)
  }
}

// Check if .env.local exists
const fs = require('fs')
const path = require('path')

const envPath = path.join(__dirname, '..', '.env.local')
if (!fs.existsSync(envPath)) {
  console.error('❌ ERROR: .env.local file not found!')
  console.error('Please create .env.local with your configuration\n')
  process.exit(1)
}

// Check required environment variables
const requiredVars = [
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL'
]

const missing = requiredVars.filter(v => !process.env[v])
if (missing.length > 0) {
  console.error('❌ ERROR: Missing required environment variables:')
  missing.forEach(v => console.error(`  - ${v}`))
  console.error('\nPlease configure these in .env.local\n')
  process.exit(1)
}

// Start the collector
startCollector().catch(error => {
  console.error('❌ Unhandled error:', error)
  process.exit(1)
})
