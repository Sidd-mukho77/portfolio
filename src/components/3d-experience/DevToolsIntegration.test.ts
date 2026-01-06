import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { 
  generatePerformanceReport, 
  createDebugStateFromScrollExperience,
  type DevToolsDebugState 
} from './DevToolsIntegration'
import type { ScrollExperienceState, CameraState, Annotation } from './types'
import * as THREE from 'three'

describe('DevToolsIntegration', () => {
  // Clean up global state between tests
  beforeEach(() => {
    if (typeof window !== 'undefined') {
      delete (window as any).__3D_EXPERIENCE_DEBUG__
    }
  })

  afterEach(() => {
    if (typeof window !== 'undefined') {
      delete (window as any).__3D_EXPERIENCE_DEBUG__
    }
  })

  describe('generatePerformanceReport', () => {
    it('should return empty report for empty history', () => {
      const report = generatePerformanceReport([])
      
      expect(report.averageFPS).toBe(0)
      expect(report.minFPS).toBe(0)
      expect(report.maxFPS).toBe(0)
      expect(report.averageFrameTime).toBe(0)
      expect(report.memoryTrend).toBe('stable')
      expect(report.recommendations).toContain('No performance data available')
    })

    it('should calculate correct FPS statistics', () => {
      const history: DevToolsDebugState[] = [
        createMockDebugState({ fps: 60 }),
        createMockDebugState({ fps: 55 }),
        createMockDebugState({ fps: 50 }),
        createMockDebugState({ fps: 65 }),
        createMockDebugState({ fps: 70 })
      ]
      
      const report = generatePerformanceReport(history)
      
      expect(report.averageFPS).toBe(60) // (60+55+50+65+70)/5 = 60
      expect(report.minFPS).toBe(50)
      expect(report.maxFPS).toBe(70)
    })

    it('should detect increasing memory trend', () => {
      const history: DevToolsDebugState[] = []
      // First half: low memory
      for (let i = 0; i < 5; i++) {
        history.push(createMockDebugState({ fps: 60, memoryMB: 50 }))
      }
      // Second half: high memory (increase > 5MB)
      for (let i = 0; i < 5; i++) {
        history.push(createMockDebugState({ fps: 60, memoryMB: 70 }))
      }
      
      const report = generatePerformanceReport(history)
      
      expect(report.memoryTrend).toBe('increasing')
      expect(report.recommendations).toContain('Memory usage is increasing - check for resource leaks')
    })

    it('should detect decreasing memory trend', () => {
      const history: DevToolsDebugState[] = []
      // First half: high memory
      for (let i = 0; i < 5; i++) {
        history.push(createMockDebugState({ fps: 60, memoryMB: 70 }))
      }
      // Second half: low memory (decrease > 5MB)
      for (let i = 0; i < 5; i++) {
        history.push(createMockDebugState({ fps: 60, memoryMB: 50 }))
      }
      
      const report = generatePerformanceReport(history)
      
      expect(report.memoryTrend).toBe('decreasing')
    })

    it('should recommend optimization for low FPS', () => {
      const history: DevToolsDebugState[] = [
        createMockDebugState({ fps: 25 }),
        createMockDebugState({ fps: 28 }),
        createMockDebugState({ fps: 22 })
      ]
      
      const report = generatePerformanceReport(history)
      
      expect(report.recommendations).toContain('Consider reducing model complexity or texture resolution')
    })

    it('should recommend optimization for high FPS variance', () => {
      const history: DevToolsDebugState[] = [
        createMockDebugState({ fps: 30 }),
        createMockDebugState({ fps: 65 }),
        createMockDebugState({ fps: 35 }),
        createMockDebugState({ fps: 70 })
      ]
      
      const report = generatePerformanceReport(history)
      
      expect(report.recommendations).toContain('FPS variance is high - consider optimizing heavy operations')
    })

    it('should report good performance when metrics are healthy', () => {
      const history: DevToolsDebugState[] = [
        createMockDebugState({ fps: 60, memoryMB: 50 }),
        createMockDebugState({ fps: 58, memoryMB: 51 }),
        createMockDebugState({ fps: 62, memoryMB: 50 }),
        createMockDebugState({ fps: 59, memoryMB: 52 }),
        createMockDebugState({ fps: 61, memoryMB: 51 })
      ]
      
      const report = generatePerformanceReport(history)
      
      expect(report.recommendations).toContain('Performance looks good!')
    })
  })

  describe('createDebugStateFromScrollExperience', () => {
    it('should create debug state with default values when optional params are missing', () => {
      const scrollState = createMockScrollExperienceState()
      
      const debugState = createDebugStateFromScrollExperience(scrollState)
      
      expect(debugState.scene.objectCount).toBe(0)
      expect(debugState.camera.position).toEqual({ x: 0, y: 0, z: 5 })
      expect(debugState.annotations.total).toBe(0)
      expect(debugState.timestamp).toBeGreaterThan(0)
    })

    it('should include camera state when provided', () => {
      const scrollState = createMockScrollExperienceState()
      const cameraState: CameraState = {
        position: new THREE.Vector3(1, 2, 3),
        lookAt: new THREE.Vector3(0, 0, 0),
        isTransitioning: true,
        progress: 0.5
      }
      
      const debugState = createDebugStateFromScrollExperience(scrollState, cameraState)
      
      expect(debugState.camera.position).toEqual({ x: 1, y: 2, z: 3 })
      expect(debugState.camera.isTransitioning).toBe(true)
    })

    it('should include annotations when provided', () => {
      const scrollState = createMockScrollExperienceState()
      scrollState.modelState.currentAnnotation = 1
      
      const annotations: Annotation[] = [
        createMockAnnotation('1'),
        createMockAnnotation('2'),
        createMockAnnotation('3')
      ]
      
      const debugState = createDebugStateFromScrollExperience(scrollState, undefined, annotations)
      
      expect(debugState.annotations.total).toBe(3)
      expect(debugState.annotations.current).toBe(1)
      expect(debugState.annotations.activeAnnotation?.id).toBe('2')
    })

    it('should include scene info when provided', () => {
      const scrollState = createMockScrollExperienceState()
      const sceneInfo = {
        objectCount: 100,
        meshCount: 50,
        lightCount: 3,
        materialCount: 10,
        textureCount: 5
      }
      
      const debugState = createDebugStateFromScrollExperience(
        scrollState, 
        undefined, 
        undefined, 
        sceneInfo
      )
      
      expect(debugState.scene).toEqual(sceneInfo)
    })

    it('should include scroll state from experience state', () => {
      const scrollState = createMockScrollExperienceState()
      scrollState.globalProgress = 0.75
      scrollState.sectionProgress = 0.5
      scrollState.currentSection = 'model'
      scrollState.scrollDirection = 'down'
      scrollState.scrollVelocity = 1.5
      
      const debugState = createDebugStateFromScrollExperience(scrollState)
      
      expect(debugState.scroll.globalProgress).toBe(0.75)
      expect(debugState.scroll.sectionProgress).toBe(0.5)
      expect(debugState.scroll.currentSection).toBe('model')
      expect(debugState.scroll.direction).toBe('down')
      expect(debugState.scroll.velocity).toBe(1.5)
    })

    it('should include performance metrics from experience state', () => {
      const scrollState = createMockScrollExperienceState()
      scrollState.performance = {
        fps: 55,
        frameTime: 18.2,
        memoryUsage: 128,
        drawCalls: 150,
        triangles: 50000
      }
      
      const debugState = createDebugStateFromScrollExperience(scrollState)
      
      expect(debugState.performance.fps).toBe(55)
      expect(debugState.performance.frameTime).toBe(18.2)
      expect(debugState.performance.drawCalls).toBe(150)
      expect(debugState.performance.triangles).toBe(50000)
    })
  })
})

// Helper functions to create mock data
function createMockDebugState(overrides: { fps?: number; memoryMB?: number } = {}): DevToolsDebugState {
  return {
    scene: {
      objectCount: 10,
      meshCount: 5,
      lightCount: 2,
      materialCount: 3,
      textureCount: 4
    },
    camera: {
      position: { x: 0, y: 0, z: 5 },
      rotation: { x: 0, y: 0, z: 0 },
      fov: 75,
      near: 0.1,
      far: 1000,
      isTransitioning: false
    },
    annotations: {
      total: 3,
      current: 0,
      activeAnnotation: null,
      progress: 0
    },
    performance: {
      fps: overrides.fps ?? 60,
      frameTime: 16.67,
      memoryUsage: overrides.memoryMB ?? 50,
      drawCalls: 100,
      triangles: 10000
    },
    scroll: {
      globalProgress: 0.5,
      sectionProgress: 0.5,
      currentSection: 'model',
      direction: 'down',
      velocity: 1
    },
    resources: {
      geometries: 10,
      textures: 5,
      programs: 3,
      memoryMB: overrides.memoryMB ?? 50
    },
    timestamp: Date.now()
  }
}

function createMockScrollExperienceState(): ScrollExperienceState {
  return {
    sections: {
      main: {} as any,
      transition: {} as any,
      model: {} as any
    },
    currentSection: 'main',
    globalProgress: 0,
    sectionProgress: 0,
    scrollDirection: 'none',
    scrollVelocity: 0,
    modelState: {
      isLoaded: false,
      currentAnnotation: 0,
      annotationProgress: 0,
      cameraTransition: {
        isActive: false,
        progress: 0,
        from: {
          position: new THREE.Vector3(0, 0, 5),
          lookAt: new THREE.Vector3(0, 0, 0),
          isTransitioning: false,
          progress: 0
        },
        to: {
          position: new THREE.Vector3(0, 0, 5),
          lookAt: new THREE.Vector3(0, 0, 0),
          isTransitioning: false,
          progress: 0
        }
      }
    },
    performance: {
      fps: 60,
      frameTime: 16.67,
      memoryUsage: 0,
      drawCalls: 0,
      triangles: 0
    },
    scrollPositionHistory: {
      main: 0,
      transition: 0,
      model: 0,
      lastSection: 'main',
      timestamp: Date.now()
    }
  }
}

function createMockAnnotation(id: string): Annotation {
  return {
    id,
    position: new THREE.Vector3(0, 0, 0),
    target: new THREE.Vector3(0, 0, 0),
    cameraPosition: new THREE.Vector3(0, 0, 5),
    title: `Annotation ${id}`,
    description: `Description for annotation ${id}`
  }
}
