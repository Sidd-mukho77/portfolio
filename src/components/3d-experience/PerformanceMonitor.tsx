import React from 'react'
import type { PerformanceMonitorProps } from './types'

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  onMetricsUpdate,
  targetFPS = 60,
  memoryThreshold = 100,
}) => {
  // Placeholder implementation - will be implemented in later tasks
  return (
    <div className="performance-monitor">
      <p>PerformanceMonitor - Target FPS: {targetFPS}</p>
    </div>
  )
}