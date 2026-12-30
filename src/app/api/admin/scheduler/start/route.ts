import { NextRequest, NextResponse } from 'next/server'
import { schedulerService } from '@/lib/scheduler/SchedulerService'

/**
 * API Route to Start the Data Collection Scheduler
 *
 * POST /api/admin/scheduler/start
 *
 * Security: Should be protected with authentication in production
 */
export async function POST(request: NextRequest) {
  try {
    // TODO: Add authentication check here
    // const session = await getServerSession(authOptions)
    // if (!session || session.user.role !== 'admin') {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    // }

    console.log('🚀 Admin requested scheduler start...')

    // Check if already running
    const stats = schedulerService.getStatistics()
    if (stats.isRunning) {
      return NextResponse.json({
        message: 'Scheduler is already running',
        isRunning: true,
        statistics: stats
      }, { status: 200 })
    }

    // Start the scheduler
    await schedulerService.start()

    const newStats = schedulerService.getStatistics()

    return NextResponse.json({
      message: 'Scheduler started successfully',
      isRunning: true,
      statistics: newStats,
      timestamp: new Date().toISOString()
    }, { status: 200 })

  } catch (error: any) {
    console.error('❌ Failed to start scheduler:', error)
    return NextResponse.json({
      error: 'Failed to start scheduler',
      details: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

// GET method to check if start endpoint is available
export async function GET(request: NextRequest) {
  return NextResponse.json({
    endpoint: '/api/admin/scheduler/start',
    method: 'POST',
    description: 'Start the data collection scheduler',
    authRequired: true,
    currentStatus: schedulerService.getStatistics().isRunning ? 'running' : 'stopped'
  })
}
