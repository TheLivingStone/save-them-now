'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface SchedulerStatus {
  systemStatus: 'healthy' | 'degraded' | 'critical' | 'stopped'
  scheduler: {
    isRunning: boolean
    activeIntervals: string[]
    totalRuns: number
    successfulRuns: number
    failedRuns: number
    successRate: string
    averageRunTime: number
    lastSuccessfulRun: string | null
  }
  dataSources: {
    total: number
    healthy: number
    unhealthy: number
    healthPercentage: string
    sources: Array<{
      id: string
      isHealthy: boolean
      lastSuccessfulSync: string | null
      consecutiveErrors: number
      lastError?: string
    }>
  }
  recentActivity: {
    lastSuccessfulSync: string | null
    hoursSinceLastSync: number | null
    recentSyncs: Array<{
      sourceId: string
      success: boolean
      startTime: string
      endTime: string
      recordsProcessed: number
      recordsAdded: number
      recordsUpdated: number
      errors: string[]
    }>
  }
  recommendations: string[]
  timestamp: string
}

export default function DataCollectionAdminPage() {
  const { data: session, status: sessionStatus } = useSession()
  const [status, setStatus] = useState<SchedulerStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/admin/scheduler/status')
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to fetch status')
      setStatus(data)
      setError(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 10000) // Refresh every 10 seconds
    return () => clearInterval(interval)
  }, [])

  const handleStart = async () => {
    setActionLoading('start')
    try {
      const response = await fetch('/api/admin/scheduler/start', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to start scheduler')
      await fetchStatus()
      alert('Scheduler started successfully!')
    } catch (err: any) {
      alert(`Failed to start scheduler: ${err.message}`)
    } finally {
      setActionLoading(null)
    }
  }

  const handleStop = async () => {
    setActionLoading('stop')
    try {
      const response = await fetch('/api/admin/scheduler/stop', { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to stop scheduler')
      await fetchStatus()
      alert('Scheduler stopped successfully!')
    } catch (err: any) {
      alert(`Failed to stop scheduler: ${err.message}`)
    } finally {
      setActionLoading(null)
    }
  }

  if (sessionStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading data collection status...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
            <h1 className="text-2xl font-bold text-gray-900 mb-3">Admin access required</h1>
            <p className="text-gray-600">
              Scheduler controls are available only to signed-in operators whose email is listed in `ADMIN_EMAILS`.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !status) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-red-800 mb-2">Error Loading Status</h2>
            <p className="text-red-600">{error || 'Unknown error'}</p>
            <button
              onClick={fetchStatus}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600 bg-green-100'
      case 'degraded': return 'text-yellow-600 bg-yellow-100'
      case 'critical': return 'text-red-600 bg-red-100'
      case 'stopped': return 'text-gray-600 bg-gray-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Data Collection Dashboard</h1>
          <p className="text-gray-600">Monitor and control the scheduled staging-collection system</p>
        </div>

        {/* System Status Card */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">System Status</h2>
            <span className={`px-4 py-2 rounded-full font-semibold ${getStatusColor(status.systemStatus)}`}>
              {status.systemStatus.toUpperCase()}
            </span>
          </div>

          {/* Control Buttons */}
          <div className="flex gap-4 mb-4">
            <button
              onClick={handleStart}
              disabled={status.scheduler.isRunning || actionLoading !== null}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {actionLoading === 'start' ? 'Starting...' : '▶ Start Scheduler'}
            </button>
            <button
              onClick={handleStop}
              disabled={!status.scheduler.isRunning || actionLoading !== null}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {actionLoading === 'stop' ? 'Stopping...' : '⏹ Stop Scheduler'}
            </button>
            <button
              onClick={fetchStatus}
              disabled={actionLoading !== null}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              🔄 Refresh
            </button>
          </div>

          {/* Scheduler Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-gray-50 p-4 rounded">
              <p className="text-sm text-gray-600">Status</p>
              <p className="text-lg font-bold">{status.scheduler.isRunning ? '🟢 Running' : '🔴 Stopped'}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <p className="text-sm text-gray-600">Success Rate</p>
              <p className="text-lg font-bold">{status.scheduler.successRate}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <p className="text-sm text-gray-600">Total Runs</p>
              <p className="text-lg font-bold">{status.scheduler.totalRuns}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <p className="text-sm text-gray-600">Last Sync</p>
              <p className="text-lg font-bold">
                {status.recentActivity.hoursSinceLastSync
                  ? `${status.recentActivity.hoursSinceLastSync.toFixed(1)}h ago`
                  : 'Never'}
              </p>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        {status.recommendations.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-bold text-yellow-800 mb-3">Recommendations</h3>
            <ul className="space-y-2">
              {status.recommendations.map((rec, idx) => (
                <li key={idx} className="text-yellow-900">• {rec}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Data Sources */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Data Sources</h2>
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Health: {status.dataSources.healthPercentage}</span>
              <span>{status.dataSources.healthy} / {status.dataSources.total} healthy</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: status.dataSources.healthPercentage }}
              ></div>
            </div>
          </div>

          <div className="space-y-3">
            {status.dataSources.sources.map((source) => (
              <div key={source.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{source.id}</span>
                  <span className={`px-3 py-1 rounded-full text-sm ${source.isHealthy ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {source.isHealthy ? '✓ Healthy' : '✗ Unhealthy'}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  <p>Last Sync: {source.lastSuccessfulSync ? new Date(source.lastSuccessfulSync).toLocaleString() : 'Never'}</p>
                  {source.consecutiveErrors > 0 && (
                    <p className="text-red-600">Consecutive Errors: {source.consecutiveErrors}</p>
                  )}
                  {source.lastError && (
                    <p className="text-red-600 text-xs mt-1">Error: {source.lastError}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Sync Activity</h2>
          <div className="space-y-3">
            {status.recentActivity.recentSyncs.map((sync, idx) => (
              <div key={idx} className={`border rounded-lg p-4 ${sync.success ? 'border-green-200' : 'border-red-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{sync.sourceId}</span>
                  <span className={`px-3 py-1 rounded-full text-sm ${sync.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {sync.success ? '✓ Success' : '✗ Failed'}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Processed:</span> {sync.recordsProcessed}
                  </div>
                  <div>
                    <span className="font-medium">Added:</span> {sync.recordsAdded}
                  </div>
                  <div>
                    <span className="font-medium">Updated:</span> {sync.recordsUpdated}
                  </div>
                  <div>
                    <span className="font-medium">Time:</span> {new Date(sync.endTime).toLocaleTimeString()}
                  </div>
                </div>
                {sync.errors.length > 0 && (
                  <div className="mt-2 text-sm text-red-600">
                    <p className="font-medium">Errors:</p>
                    {sync.errors.map((err, i) => (
                      <p key={i} className="text-xs">• {err}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-gray-500">
          Last updated: {new Date(status.timestamp).toLocaleString()}
          <br />
          Auto-refreshes every 10 seconds
        </div>
      </div>
    </div>
  )
}
