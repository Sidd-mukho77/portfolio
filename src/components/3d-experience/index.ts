// 3D Model Scroll Experience Components
export { 
  ScrollExperienceProvider, 
  useScrollExperience, 
  useScrollProgress, 
  usePerformanceMetrics,
  calculateScrollProgress,
  normalizeScrollProgress
} from './ScrollExperienceProvider'
export { ModelViewer } from './ModelViewer'
export { AnnotationManager } from './AnnotationManager'
export { CameraController } from './CameraController'
export { UIOverlay } from './UIOverlay'
export { PerformanceMonitor } from './PerformanceMonitor'
export { GLBLoader, useGLBLoader, preloadGLB } from './GLBLoader'
export { ResourceManager, useResourceManager } from './ResourceManager'
export { 
  useDevToolsIntegration,
  DebugOverlay,
  createDebugStateFromScrollExperience,
  generatePerformanceReport,
  useCameraDebug,
  useAnnotationDebug
} from './DevToolsIntegration'

// Types
export type * from './types'
export type { 
  DevToolsDebugState, 
  DevToolsConfig, 
  PerformanceReport,
  DebugOverlayProps 
} from './DevToolsIntegration'