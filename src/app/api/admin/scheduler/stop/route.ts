import { NextRequest, NextResponse } from 'next/server'
import { schedulerService } from '@/lib/scheduler/SchedulerService'

/**
 * API Route to Stop the Data Collection Scheduler
 *
 * POST /api/admin/scheduler/stop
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

    console.log('🛑 Admin requested scheduler stop...')

    // Check if already stopped
    const stats = schedulerService.getStatistics()
    if (!stats.isRunning) {
      return NextResponse.json({
        message: 'Scheduler is already stopped',
        isRunning: false,
        statistics: stats
      }, { status: 200 })
    }

    // Stop the scheduler
    await schedulerService.stop()

    const newStats = schedulerService.getStatistics()

    return NextResponse.json({
      message: 'Scheduler stopped successfully',
      isRunning: false,
      statistics: newStats,
      timestamp: new Date().toISOString()
    }, { status: 200 })

  } catch (error: any) {
    console.error('❌ Failed to stop scheduler:', error)
    return NextResponse.json({
      error: 'Failed to stop scheduler',
      details: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

// GET method to check if stop endpoint is available
export async function GET(request: NextRequest) {
  return NextResponse.json({
    endpoint: '/api/admin/scheduler/stop',
    method: 'POST',
    description: 'Stop the data collection scheduler',
    authRequired: true,
    currentStatus: schedulerService.getStatistics().isRunning ? 'running' : 'stopped'
  })
}
