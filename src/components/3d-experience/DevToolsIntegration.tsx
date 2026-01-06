import { useEffect, useRef, useCallback, useState } from 'react'
import type { 
  PerformanceMetrics, 
  CameraState, 
  Annotation,
  ScrollExperienceState 
} from './types'

/**
 * DevTools debug state interface for 3D scene inspection
 */
export interface DevToolsDebugState {
  // Scene information
  scene: {
    objectCount: number
    meshCount: number
    lightCount: number
    materialCount: number
    textureCount: number
  }
  
  // Camera state
  camera: {
    position: { x: number; y: number; z: number }
    rotation: { x: number; y: number; z: number }
    fov: number
    near: number
    far: number
    isTransitioning: boolean
  }
  
  // Annotation state
  annotations: {
    total: number
    current: number
    activeAnnotation: Annotation | null
    progress: number
  }
  
  // Performance metrics
  performance: PerformanceMetrics
  
  // Scroll state
  scroll: {
    globalProgress: number
    sectionProgress: number
    currentSection: string
    direction: string
    velocity: number
  }
  
  // Resource usage
  resources: {
    geometries: number
    textures: number
    programs: number
    memoryMB: number
  }
  
  // Timestamp
  timestamp: number
}

/**
 * Configuration for DevTools integration
 */
export interface DevToolsConfig {
  enabled: boolean
  logToConsole: boolean
  updateInterval: number // ms
  showOverlay: boolean
  captureHistory: boolean
  historySize: number
}

const defaultConfig: DevToolsConfig = {
  enabled: true,
  logToConsole: false,
  updateInterval: 100,
  showOverlay: false,
  captureHistory: true,
  historySize: 100
}

/**
 * Global debug state accessible from Chrome DevTools console
 */
declare global {
  interface Window {
    __3D_EXPERIENCE_DEBUG__: {
      state: DevToolsDebugState | null
      history: DevToolsDebugState[]
      config: DevToolsConfig
      getState: () => DevToolsDebugState | null
      getHistory: () => DevToolsDebugState[]
      clearHistory: () => void
      setConfig: (config: Partial<DevToolsConfig>) => void
      logState: () => void
      exportState: () => string
      getPerformanceReport: () => PerformanceReport
    }
  }
}

/**
 * Performance report interface
 */
export interface PerformanceReport {
  averageFPS: number
  minFPS: number
  maxFPS: number
  averageFrameTime: number
  memoryTrend: 'stable' | 'increasing' | 'decreasing'
  recommendations: string[]
}

/**
 * Hook for DevTools integration
 */
export function useDevToolsIntegration(config: Partial<DevToolsConfig> = {}) {
  const mergedConfig = { ...defaultConfig, ...config }
  const historyRef = useRef<DevToolsDebugState[]>([])
  const [currentState, setCurrentState] = useState<DevToolsDebugState | null>(null)
  
  // Initialize global debug object
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    window.__3D_EXPERIENCE_DEBUG__ = {
      state: null,
      history: [],
      config: mergedConfig,
      
      getState: () => window.__3D_EXPERIENCE_DEBUG__.state,
      
      getHistory: () => window.__3D_EXPERIENCE_DEBUG__.history,
      
      clearHistory: () => {
        window.__3D_EXPERIENCE_DEBUG__.history = []
        historyRef.current = []
      },
      
      setConfig: (newConfig: Partial<DevToolsConfig>) => {
        window.__3D_EXPERIENCE_DEBUG__.config = {
          ...window.__3D_EXPERIENCE_DEBUG__.config,
          ...newConfig
        }
      },
      
      logState: () => {
        const state = window.__3D_EXPERIENCE_DEBUG__.state
        if (state) {
          console.group('🎮 3D Experience Debug State')
          console.log('📊 Performance:', state.performance)
          console.log('📷 Camera:', state.camera)
          console.log('📍 Annotations:', state.annotations)
          console.log('📜 Scroll:', state.scroll)
          console.log('🎨 Scene:', state.scene)
          console.log('💾 Resources:', state.resources)
          console.groupEnd()
        } else {
          console.log('No debug state available')
        }
      },
      
      exportState: () => {
        return JSON.stringify(window.__3D_EXPERIENCE_DEBUG__.state, null, 2)
      },
      
      getPerformanceReport: () => {
        return generatePerformanceReport(historyRef.current)
      }
    }
    
    // Log initialization message
    if (mergedConfig.logToConsole) {
      console.log('🔧 3D Experience DevTools Integration initialized')
      console.log('Access debug state via: window.__3D_EXPERIENCE_DEBUG__')
    }
    
    return () => {
      // Cleanup global object on unmount
      if (typeof window !== 'undefined') {
        delete (window as any).__3D_EXPERIENCE_DEBUG__
      }
    }
  }, [mergedConfig])
  
  // Update debug state
  const updateDebugState = useCallback((state: DevToolsDebugState) => {
    if (!mergedConfig.enabled) return
    
    setCurrentState(state)
    
    if (typeof window !== 'undefined' && window.__3D_EXPERIENCE_DEBUG__) {
      window.__3D_EXPERIENCE_DEBUG__.state = state
      
      // Capture history if enabled
      if (mergedConfig.captureHistory) {
        historyRef.current.push(state)
        
        // Trim history to configured size
        if (historyRef.current.length > mergedConfig.historySize) {
          historyRef.current = historyRef.current.slice(-mergedConfig.historySize)
        }
        
        window.__3D_EXPERIENCE_DEBUG__.history = historyRef.current
      }
      
      // Log to console if enabled
      if (mergedConfig.logToConsole) {
        console.log('📊 Debug State Update:', state)
      }
    }
  }, [mergedConfig])
  
  return {
    updateDebugState,
    currentState,
    config: mergedConfig
  }
}

/**
 * Generate performance report from history
 */
export function generatePerformanceReport(history: DevToolsDebugState[]): PerformanceReport {
  if (history.length === 0) {
    return {
      averageFPS: 0,
      minFPS: 0,
      maxFPS: 0,
      averageFrameTime: 0,
      memoryTrend: 'stable',
      recommendations: ['No performance data available']
    }
  }
  
  const fpsValues = history.map(s => s.performance.fps)
  const frameTimeValues = history.map(s => s.performance.frameTime)
  const memoryValues = history.map(s => s.resources.memoryMB)
  
  const averageFPS = fpsValues.reduce((a, b) => a + b, 0) / fpsValues.length
  const minFPS = Math.min(...fpsValues)
  const maxFPS = Math.max(...fpsValues)
  const averageFrameTime = frameTimeValues.reduce((a, b) => a + b, 0) / frameTimeValues.length
  
  // Determine memory trend
  let memoryTrend: 'stable' | 'increasing' | 'decreasing' = 'stable'
  if (memoryValues.length >= 10) {
    const firstHalf = memoryValues.slice(0, Math.floor(memoryValues.length / 2))
    const secondHalf = memoryValues.slice(Math.floor(memoryValues.length / 2))
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length
    
    const diff = secondAvg - firstAvg
    if (diff > 5) memoryTrend = 'increasing'
    else if (diff < -5) memoryTrend = 'decreasing'
  }
  
  // Generate recommendations
  const recommendations: string[] = []
  
  if (averageFPS < 30) {
    recommendations.push('Consider reducing model complexity or texture resolution')
  }
  if (averageFPS < 60 && averageFPS >= 30) {
    recommendations.push('Performance is acceptable but could be improved')
  }
  if (memoryTrend === 'increasing') {
    recommendations.push('Memory usage is increasing - check for resource leaks')
  }
  if (maxFPS - minFPS > 30) {
    recommendations.push('FPS variance is high - consider optimizing heavy operations')
  }
  if (recommendations.length === 0) {
    recommendations.push('Performance looks good!')
  }
  
  return {
    averageFPS: Math.round(averageFPS),
    minFPS,
    maxFPS,
    averageFrameTime: Math.round(averageFrameTime * 100) / 100,
    memoryTrend,
    recommendations
  }
}

/**
 * Create debug state from scroll experience state
 */
export function createDebugStateFromScrollExperience(
  scrollState: ScrollExperienceState,
  cameraState?: CameraState,
  annotations?: Annotation[],
  sceneInfo?: {
    objectCount: number
    meshCount: number
    lightCount: number
    materialCount: number
    textureCount: number
  },
  resourceInfo?: {
    geometries: number
    textures: number
    programs: number
  }
): DevToolsDebugState {
  return {
    scene: sceneInfo || {
      objectCount: 0,
      meshCount: 0,
      lightCount: 0,
      materialCount: 0,
      textureCount: 0
    },
    camera: {
      position: cameraState?.position 
        ? { x: cameraState.position.x, y: cameraState.position.y, z: cameraState.position.z }
        : { x: 0, y: 0, z: 5 },
      rotation: { x: 0, y: 0, z: 0 },
      fov: 75,
      near: 0.1,
      far: 1000,
      isTransitioning: cameraState?.isTransitioning || false
    },
    annotations: {
      total: annotations?.length || 0,
      current: scrollState.modelState.currentAnnotation,
      activeAnnotation: annotations?.[scrollState.modelState.currentAnnotation] || null,
      progress: scrollState.modelState.annotationProgress
    },
    performance: scrollState.performance,
    scroll: {
      globalProgress: scrollState.globalProgress,
      sectionProgress: scrollState.sectionProgress,
      currentSection: scrollState.currentSection,
      direction: scrollState.scrollDirection,
      velocity: scrollState.scrollVelocity
    },
    resources: {
      geometries: resourceInfo?.geometries || 0,
      textures: resourceInfo?.textures || 0,
      programs: resourceInfo?.programs || 0,
      memoryMB: scrollState.performance.memoryUsage
    },
    timestamp: Date.now()
  }
}

/**
 * Debug overlay component for real-time metrics display
 */
export interface DebugOverlayProps {
  state: DevToolsDebugState | null
  visible: boolean
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
}

export function DebugOverlay({ state, visible, position = 'top-right' }: DebugOverlayProps) {
  if (!visible || !state) return null
  
  const positionStyles: Record<string, React.CSSProperties> = {
    'top-left': { top: 10, left: 10 },
    'top-right': { top: 10, right: 10 },
    'bottom-left': { bottom: 10, left: 10 },
    'bottom-right': { bottom: 10, right: 10 }
  }
  
  const fpsColor = state.performance.fps >= 55 ? '#4ade80' 
    : state.performance.fps >= 30 ? '#fbbf24' 
    : '#ef4444'
  
  return (
    <div
      style={{
        position: 'fixed',
        ...positionStyles[position],
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        color: '#fff',
        padding: '12px 16px',
        borderRadius: '8px',
        fontFamily: 'monospace',
        fontSize: '12px',
        zIndex: 10000,
        minWidth: '200px',
        backdropFilter: 'blur(4px)',
        border: '1px solid rgba(255, 255, 255, 0.1)'
      }}
    >
      <div style={{ marginBottom: '8px', fontWeight: 'bold', color: '#60a5fa' }}>
        🎮 3D Debug
      </div>
      
      {/* Performance */}
      <div style={{ marginBottom: '6px' }}>
        <span style={{ color: '#9ca3af' }}>FPS: </span>
        <span style={{ color: fpsColor, fontWeight: 'bold' }}>{state.performance.fps}</span>
        <span style={{ color: '#6b7280', marginLeft: '8px' }}>
          ({state.performance.frameTime.toFixed(1)}ms)
        </span>
      </div>
      
      {/* Memory */}
      <div style={{ marginBottom: '6px' }}>
        <span style={{ color: '#9ca3af' }}>Memory: </span>
        <span>{state.resources.memoryMB.toFixed(1)} MB</span>
      </div>
      
      {/* Scroll */}
      <div style={{ marginBottom: '6px' }}>
        <span style={{ color: '#9ca3af' }}>Section: </span>
        <span style={{ color: '#a78bfa' }}>{state.scroll.currentSection}</span>
        <span style={{ color: '#6b7280', marginLeft: '8px' }}>
          ({(state.scroll.globalProgress * 100).toFixed(0)}%)
        </span>
      </div>
      
      {/* Annotations */}
      <div style={{ marginBottom: '6px' }}>
        <span style={{ color: '#9ca3af' }}>Annotation: </span>
        <span>{state.annotations.current + 1}/{state.annotations.total}</span>
      </div>
      
      {/* Camera */}
      <div style={{ marginBottom: '6px' }}>
        <span style={{ color: '#9ca3af' }}>Camera: </span>
        <span style={{ fontSize: '10px' }}>
          ({state.camera.position.x.toFixed(1)}, 
          {state.camera.position.y.toFixed(1)}, 
          {state.camera.position.z.toFixed(1)})
        </span>
      </div>
      
      {/* Scene */}
      <div>
        <span style={{ color: '#9ca3af' }}>Objects: </span>
        <span>{state.scene.objectCount}</span>
        <span style={{ color: '#6b7280', marginLeft: '8px' }}>
          ({state.scene.meshCount} meshes)
        </span>
      </div>
    </div>
  )
}

/**
 * Hook for debugging camera state
 */
export function useCameraDebug() {
  const logCameraState = useCallback((state: CameraState, label?: string) => {
    console.group(`📷 Camera State${label ? ` - ${label}` : ''}`)
    console.log('Position:', state.position)
    console.log('LookAt:', state.lookAt)
    console.log('Is Transitioning:', state.isTransitioning)
    console.log('Progress:', state.progress)
    console.groupEnd()
  }, [])
  
  return { logCameraState }
}

/**
 * Hook for debugging annotation state
 */
export function useAnnotationDebug() {
  const logAnnotationState = useCallback((
    annotations: Annotation[],
    currentIndex: number,
    progress: number
  ) => {
    console.group('📍 Annotation State')
    console.log('Total Annotations:', annotations.length)
    console.log('Current Index:', currentIndex)
    console.log('Progress:', progress)
    if (annotations[currentIndex]) {
      console.log('Active Annotation:', annotations[currentIndex])
    }
    console.groupEnd()
  }, [])
  
  return { logAnnotationState }
}

export default {
  useDevToolsIntegration,
  DebugOverlay,
  createDebugStateFromScrollExperience,
  generatePerformanceReport,
  useCameraDebug,
  useAnnotationDebug
}
