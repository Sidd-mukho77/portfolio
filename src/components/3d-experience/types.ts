import * as THREE from 'three'

// Core Interfaces
export interface ScrollExperienceProviderProps {
  modelPath: string
  children: React.ReactNode
  onSectionChange?: (section: 'main' | 'transition' | 'model') => void
}

export interface ScrollState {
  currentSection: 'main' | 'transition' | 'model'
  scrollProgress: number // 0-1
  modelProgress: number // 0-1 within model section
  currentAnnotation: number
  isLoading: boolean
}

// Model Interfaces
export interface ModelViewerProps {
  modelPath: string
  scrollProgress: number
  onLoad?: (annotations: Annotation[]) => void
  onError?: (error: Error) => void
}

export interface GLBModelData {
  scene: THREE.Group
  animations: THREE.AnimationClip[]
  annotations: Annotation[]
  materials: THREE.Material[]
  cameras?: THREE.Camera[]
}

// Annotation System
export interface Annotation {
  id: string
  position: THREE.Vector3
  target: THREE.Vector3 // Camera look-at target
  cameraPosition: THREE.Vector3
  title?: string
  description?: string
  metadata?: Record<string, any>
}

export interface AnnotationManagerProps {
  annotations: Annotation[]
  currentIndex: number
  onAnnotationChange?: (annotation: Annotation, index: number) => void
}

// Camera Control
export interface CameraControllerProps {
  targetPosition: THREE.Vector3
  targetLookAt: THREE.Vector3
  transitionDuration: number
  easing?: (t: number) => number
}

export interface CameraState {
  position: THREE.Vector3
  lookAt: THREE.Vector3
  isTransitioning: boolean
  progress: number
}

// GSAP ScrollTrigger Integration
export interface ScrollTriggerConfig {
  trigger: string
  start: string
  end: string
  scrub: boolean | number
  onUpdate: (self: any) => void // ScrollTrigger type
  onEnter?: () => void
  onLeave?: () => void
}

export interface ScrollSection {
  name: string
  element: HTMLElement
  scrollTrigger: any // ScrollTrigger type
  progressRange: [number, number]
}

// Three.js Scene Configuration
export interface ThreeSceneProps {
  modelData: GLBModelData
  cameraState: CameraState
  lightingConfig: LightingConfig
  performanceConfig: PerformanceConfig
}

export interface LightingConfig {
  ambientIntensity: number
  directionalLight: {
    intensity: number
    position: THREE.Vector3
    color: THREE.Color
  }
  environmentMap?: THREE.Texture
}

export interface PerformanceConfig {
  targetFPS: number
  adaptiveQuality: boolean
  memoryThreshold: number
  pauseWhenHidden: boolean
}

// GLB Model Structure
export interface GLBModel {
  // Core Three.js data
  scene: THREE.Group
  animations: THREE.AnimationClip[]
  materials: THREE.Material[]
  
  // Custom annotation data (embedded in GLB extras)
  annotations: {
    points: Annotation[]
    sequence: number[]
    metadata: {
      title: string
      description: string
      totalDuration: number
    }
  }
  
  // Performance optimization data
  lodLevels?: {
    high: THREE.Group
    medium: THREE.Group
    low: THREE.Group
  }
  
  // Bounding information
  boundingBox: THREE.Box3
  boundingSphere: THREE.Sphere
}

// Scroll State Management
export interface ScrollExperienceState {
  // Section management
  sections: {
    main: ScrollSection
    transition: ScrollSection
    model: ScrollSection
  }
  
  // Current state
  currentSection: keyof ScrollExperienceState['sections']
  globalProgress: number // 0-1 across entire experience
  sectionProgress: number // 0-1 within current section
  scrollDirection: 'up' | 'down' | 'none' // Current scroll direction
  scrollVelocity: number // Current scroll velocity (pixels per millisecond)
  
  // Model-specific state
  modelState: {
    isLoaded: boolean
    currentAnnotation: number
    annotationProgress: number // 0-1 within current annotation
    cameraTransition: {
      isActive: boolean
      progress: number
      from: CameraState
      to: CameraState
    }
  }
  
  // Performance tracking
  performance: {
    fps: number
    frameTime: number
    memoryUsage: number
    drawCalls: number
    triangles: number
  }
  
  // Scroll position preservation
  scrollPositionHistory: {
    main: number // Scroll position in main section
    transition: number // Scroll position in transition section
    model: number // Scroll position in model section
    lastSection: keyof ScrollExperienceState['sections'] // Last visited section
    timestamp: number // When position was last saved
  }
}

// Scroll Position Preservation
export interface ScrollPositionState {
  section: 'main' | 'transition' | 'model'
  scrollY: number
  progress: number
  timestamp: number
}

export interface ScrollRestorationConfig {
  smooth: boolean
  duration: number
  easing?: (t: number) => number
  onComplete?: () => void
}

// Error Handling
export interface ErrorRecoveryConfig {
  maxRetries: number
  fallbackQuality: 'low' | 'medium'
  gracefulDegradation: boolean
  userNotification: boolean
}

export interface ErrorHandler {
  onModelLoadError: (error: Error) => void
  onAnimationError: (error: Error) => void
  onPerformanceIssue: (metrics: PerformanceMetrics) => void
  onMemoryPressure: () => void
}

export interface PerformanceMetrics {
  fps: number
  frameTime: number
  memoryUsage: number
  drawCalls: number
  triangles: number
}

// UI Components
export interface UIOverlayProps {
  isLoading: boolean
  currentAnnotation?: Annotation
  loadingProgress?: number
  error?: Error
}

export interface LoadingIndicatorProps {
  progress?: number
  message?: string
}

export interface AnnotationDisplayProps {
  annotation: Annotation
  isVisible: boolean
  onClose?: () => void
}

// Performance Monitor
export interface PerformanceMonitorProps {
  onMetricsUpdate: (metrics: PerformanceMetrics) => void
  targetFPS?: number
  memoryThreshold?: number
}