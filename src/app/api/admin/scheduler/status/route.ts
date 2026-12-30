import { NextRequest, NextResponse } from 'next/server'
import { schedulerService } from '@/lib/scheduler/SchedulerService'
import { dataSourceManager } from '@/lib/data-sources/DataSourceManager'
import { requireAdminApiAccess } from '@/lib/auth/admin-access'

/**
 * API Route to Get Scheduler Status
 *
 * GET /api/admin/scheduler/status
 *
 * Returns detailed status information about the data collection scheduler
 */
export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if (!access.ok) return access.response

  try {
    // Get scheduler statistics
    const schedulerStats = schedulerService.getStatistics()

    // Get data source statuses
    const dataSourceStatuses = dataSourceManager.getAllStatus()

    // Get recent sync history
    const recentHistory = await dataSourceManager.getRecentSyncHistory(10)

    // Calculate health metrics
    const healthySources = dataSourceStatuses.filter(s => s.isHealthy).length
    const totalSources = dataSourceStatuses.length
    const healthPercentage = totalSources > 0 ? (healthySources / totalSources * 100).toFixed(1) : '0'

    // Get most recent successful sync
    const lastSuccessfulSync = recentHistory.find(h => h.success)
    const lastSyncTime = lastSuccessfulSync ? lastSuccessfulSync.endTime : null
    const timeSinceLastSync = lastSyncTime ? Date.now() - new Date(lastSyncTime).getTime() : null
    const hoursSinceLastSync = timeSinceLastSync ? (timeSinceLastSync / (1000 * 60 * 60)).toFixed(1) : null

    // Determine overall system status
    let systemStatus: 'healthy' | 'degraded' | 'critical' | 'stopped'
    if (!schedulerStats.isRunning) {
      systemStatus = 'stopped'
    } else if (healthPercentage === '100' && hoursSinceLastSync && parseFloat(hoursSinceLastSync) < 2) {
      systemStatus = 'healthy'
    } else if (healthPercentage === '0' || (hoursSinceLastSync && parseFloat(hoursSinceLastSync) > 12)) {
      systemStatus = 'critical'
    } else {
      systemStatus = 'degraded'
    }

    return NextResponse.json({
      systemStatus,
      scheduler: {
        isRunning: schedulerStats.isRunning,
        activeIntervals: schedulerStats.activeIntervals,
        totalRuns: schedulerStats.totalRuns,
        successfulRuns: schedulerStats.successfulRuns,
        failedRuns: schedulerStats.failedRuns,
        successRate: schedulerStats.successRate,
        averageRunTime: schedulerStats.averageRunTime,
        lastSuccessfulRun: schedulerStats.lastSuccessfulRun,
        config: schedulerStats.config
      },
      dataSources: {
        total: totalSources,
        healthy: healthySources,
        unhealthy: totalSources - healthySources,
        healthPercentage: healthPercentage + '%',
        sources: dataSourceStatuses.map(source => ({
          id: source.sourceId,
          isHealthy: source.isHealthy,
          lastSuccessfulSync: source.lastSuccessfulSync,
          consecutiveErrors: source.consecutiveErrors,
          averageResponseTime: source.averageResponseTime,
          lastError: source.lastError
        }))
      },
      recentActivity: {
        lastSuccessfulSync: lastSyncTime,
        hoursSinceLastSync: hoursSinceLastSync ? parseFloat(hoursSinceLastSync) : null,
        recentSyncs: recentHistory.slice(0, 5).map(sync => ({
          sourceId: sync.sourceId,
          success: sync.success,
          startTime: sync.startTime,
          endTime: sync.endTime,
          recordsProcessed: sync.recordsProcessed,
          recordsAdded: sync.recordsAdded,
          recordsUpdated: sync.recordsUpdated,
          errors: sync.errors
        }))
      },
      recommendations: generateRecommendations(systemStatus, schedulerStats, dataSourceStatuses, hoursSinceLastSync),
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('❌ Failed to get scheduler status:', error)
    return NextResponse.json({
      error: 'Failed to get scheduler status',
      details: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

function generateRecommendations(
  systemStatus: string,
  schedulerStats: any,
  dataSourceStatuses: any[],
  hoursSinceLastSync: string | null
): string[] {
  const recommendations: string[] = []

  if (!schedulerStats.isRunning) {
    recommendations.push('⚠️ Scheduler is not running - start it to enable data collection')
  }

  if (hoursSinceLastSync && parseFloat(hoursSinceLastSync) > 6) {
    recommendations.push(`⚠️ Data is ${hoursSinceLastSync} hours stale - consider forcing a collection`)
  }

  const unhealthySources = dataSourceStatuses.filter(s => !s.isHealthy)
  if (unhealthySources.length > 0) {
    recommendations.push(`⚠️ ${unhealthySources.length} data source(s) unhealthy: ${unhealthySources.map(s => s.sourceId).join(', ')}`)
  }

  if (schedulerStats.failedRuns > schedulerStats.successfulRuns) {
    recommendations.push('⚠️ More failed runs than successful - check error logs')
  }

  if (systemStatus === 'healthy') {
    recommendations.push('✅ System operating normally')
  }

  if (systemStatus === 'critical') {
    recommendations.push('🚨 CRITICAL: Immediate attention required - multiple systems failing')
  }

  return recommendations
}
