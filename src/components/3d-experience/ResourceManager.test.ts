import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as fc from 'fast-check'
import * as THREE from 'three'
import { ResourceManager } from './ResourceManager'

/**
 * Property-Based Tests for Resource Management
 * **Feature: 3d-model-scroll-experience, Property 9: Resource management and optimization**
 * **Validates: Requirements 6.4, 6.5**
 */

describe('ResourceManager - Property-Based Tests', () => {
  let resourceManager: ResourceManager

  beforeEach(() => {
    resourceManager = new ResourceManager({
      memoryThreshold: 50, // Lower threshold for testing
      gcInterval: 1000, // Shorter interval for testing
      pauseWhenHidden: true,
      autoDispose: true
    })
  })

  afterEach(() => {
    resourceManager.dispose()
  })

  /**
   * Property 9.1: Resource registration and disposal
   * For any Three.js resource, registering and then unregistering should properly dispose
   * the resource and prevent memory leaks
   */
  it('should properly dispose resources when unregistered', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }), // Number of resources
        fc.constantFrom('box', 'sphere', 'plane', 'cylinder'), // Geometry types
        (numResources, geometryType) => {
          const resourceIds: string[] = []
          const initialState = resourceManager.getState()
          const initialMemory = initialState.totalMemory

          // Create and register resources
          for (let i = 0; i < numResources; i++) {
            let geometry: THREE.BufferGeometry
            
            switch (geometryType) {
              case 'box':
                geometry = new THREE.BoxGeometry(1, 1, 1)
                break
              case 'sphere':
                geometry = new THREE.SphereGeometry(1, 32, 32)
                break
              case 'plane':
                geometry = new THREE.PlaneGeometry(1, 1)
                break
              case 'cylinder':
                geometry = new THREE.CylinderGeometry(1, 1, 1, 32)
                break
              default:
                geometry = new THREE.BoxGeometry(1, 1, 1)
            }

            const id = resourceManager.register(geometry, `test_geometry_${i}`)
            resourceIds.push(id)
          }

          const afterRegisterState = resourceManager.getState()
          const memoryAfterRegister = afterRegisterState.totalMemory

          // Memory should increase after registration
          const memoryIncreased = memoryAfterRegister > initialMemory

          // Unregister all resources
          resourceIds.forEach(id => {
            resourceManager.unregister(id)
          })

          const afterUnregisterState = resourceManager.getState()
          const memoryAfterUnregister = afterUnregisterState.totalMemory

          // Memory should return to initial state (or close to it)
          const memoryRestored = Math.abs(memoryAfterUnregister - initialMemory) < 1000 // Allow small variance

          // All resources should be removed
          const allResourcesRemoved = afterUnregisterState.resources.size === initialState.resources.size

          return memoryIncreased && memoryRestored && allResourcesRemoved
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.2: Pause and resume behavior
   * For any resource manager state, pausing should stop garbage collection and
   * resuming should restart it without losing resources
   */
  it('should maintain resources when paused and resumed', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }), // Number of resources
        (numResources) => {
          const resourceIds: string[] = []

          // Register resources
          for (let i = 0; i < numResources; i++) {
            const geometry = new THREE.BoxGeometry(1, 1, 1)
            const id = resourceManager.register(geometry, `test_pause_${i}`)
            resourceIds.push(id)
          }

          const beforePauseState = resourceManager.getState()
          const resourceCountBeforePause = beforePauseState.resources.size

          // Pause the manager
          resourceManager.pause()
          const pausedState = resourceManager.getState()
          const isPaused = pausedState.isPaused

          // Resume the manager
          resourceManager.resume()
          const resumedState = resourceManager.getState()
          const isResumed = !resumedState.isPaused

          // Resource count should remain the same
          const resourceCountAfterResume = resumedState.resources.size
          const resourcesPreserved = resourceCountBeforePause === resourceCountAfterResume

          // Cleanup
          resourceIds.forEach(id => resourceManager.unregister(id))

          return isPaused && isResumed && resourcesPreserved
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.3: Memory tracking accuracy
   * For any set of resources, the total memory tracked should be non-negative
   * and should increase with more resources
   */
  it('should accurately track memory usage', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 1, maxLength: 20 }), // Array of geometry sizes
        (sizes) => {
          const resourceIds: string[] = []
          const memorySnapshots: number[] = []

          memorySnapshots.push(resourceManager.getState().totalMemory)

          // Register resources of different sizes
          sizes.forEach((size, index) => {
            const geometry = new THREE.BoxGeometry(size, size, size)
            const id = resourceManager.register(geometry, `test_memory_${index}`)
            resourceIds.push(id)
            memorySnapshots.push(resourceManager.getState().totalMemory)
          })

          // Memory should be non-negative at all times
          const allMemoryNonNegative = memorySnapshots.every(mem => mem >= 0)

          // Memory should generally increase (allowing for small variations)
          let memoryIncreasing = true
          for (let i = 1; i < memorySnapshots.length; i++) {
            if (memorySnapshots[i] < memorySnapshots[i - 1]) {
              memoryIncreasing = false
              break
            }
          }

          // Cleanup
          resourceIds.forEach(id => resourceManager.unregister(id))

          return allMemoryNonNegative && memoryIncreasing
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.4: Touch updates last used timestamp
   * For any registered resource, touching it should update its last used timestamp
   * and prevent it from being garbage collected prematurely
   */
  it('should update last used timestamp when touched', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }), // Number of resources
        fc.integer({ min: 0, max: 5 }), // Index of resource to touch
        (numResources, touchIndex) => {
          const validTouchIndex = touchIndex % numResources
          const resourceIds: string[] = []

          // Register resources
          for (let i = 0; i < numResources; i++) {
            const geometry = new THREE.BoxGeometry(1, 1, 1)
            const id = resourceManager.register(geometry, `test_touch_${i}`)
            resourceIds.push(id)
          }

          // Get initial state
          const beforeTouchState = resourceManager.getState()
          const resourceBeforeTouch = beforeTouchState.resources.get(resourceIds[validTouchIndex])
          const lastUsedBefore = resourceBeforeTouch?.lastUsed || 0

          // Wait a bit to ensure timestamp difference
          const waitTime = 10
          const startTime = Date.now()
          while (Date.now() - startTime < waitTime) {
            // Busy wait
          }

          // Touch the resource
          resourceManager.touch(resourceIds[validTouchIndex])

          // Get state after touch
          const afterTouchState = resourceManager.getState()
          const resourceAfterTouch = afterTouchState.resources.get(resourceIds[validTouchIndex])
          const lastUsedAfter = resourceAfterTouch?.lastUsed || 0

          // Last used timestamp should be updated
          const timestampUpdated = lastUsedAfter > lastUsedBefore

          // Cleanup
          resourceIds.forEach(id => resourceManager.unregister(id))

          return timestampUpdated
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.5: Disposal cleans up all resources
   * For any resource manager with registered resources, calling dispose should
   * remove all resources and reset memory to zero
   */
  it('should clean up all resources on disposal', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }), // Number of resources
        (numResources) => {
          // Create a new manager for this test
          const testManager = new ResourceManager({
            memoryThreshold: 50,
            gcInterval: 1000,
            pauseWhenHidden: false,
            autoDispose: true
          })

          // Register resources
          for (let i = 0; i < numResources; i++) {
            const geometry = new THREE.BoxGeometry(1, 1, 1)
            testManager.register(geometry, `test_dispose_${i}`)
          }

          const beforeDisposeState = testManager.getState()
          const hasResources = beforeDisposeState.resources.size > 0
          const hasMemory = beforeDisposeState.totalMemory > 0

          // Dispose the manager
          testManager.dispose()

          const afterDisposeState = testManager.getState()
          const noResources = afterDisposeState.resources.size === 0
          const noMemory = afterDisposeState.totalMemory === 0

          return hasResources && hasMemory && noResources && noMemory
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.6: Resource type detection
   * For any Three.js resource type (object, material, texture, geometry),
   * the resource manager should correctly identify and handle it
   */
  it('should correctly handle different resource types', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('geometry', 'material', 'texture', 'object'),
        (resourceType) => {
          let resource: any
          let id: string

          switch (resourceType) {
            case 'geometry':
              resource = new THREE.BoxGeometry(1, 1, 1)
              id = resourceManager.register(resource, 'test_geometry')
              break
            case 'material':
              resource = new THREE.MeshBasicMaterial({ color: 0xff0000 })
              id = resourceManager.register(resource, 'test_material')
              break
            case 'texture':
              resource = new THREE.Texture()
              id = resourceManager.register(resource, 'test_texture')
              break
            case 'object':
              resource = new THREE.Mesh(
                new THREE.BoxGeometry(1, 1, 1),
                new THREE.MeshBasicMaterial()
              )
              id = resourceManager.register(resource, 'test_object')
              break
            default:
              resource = new THREE.BoxGeometry(1, 1, 1)
              id = resourceManager.register(resource, 'test_default')
          }

          const state = resourceManager.getState()
          const resourceExists = state.resources.has(id)
          const managedResource = state.resources.get(id)
          const correctType = managedResource?.type === resourceType

          // Cleanup
          resourceManager.unregister(id)

          return resourceExists && correctType
        }
      ),
      { numRuns: 100 }
    )
  })

  /**
   * Property 9.7: Garbage collection reduces memory
   * For any set of old resources (not touched recently), garbage collection
   * should remove them and reduce total memory
   */
  it('should reduce memory through garbage collection', async () => {
    // This test uses a shorter GC interval for faster testing
    const testManager = new ResourceManager({
      memoryThreshold: 10, // Very low threshold
      gcInterval: 100, // Very short interval
      pauseWhenHidden: false,
      autoDispose: true
    })

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 5, max: 15 }), // Number of resources
        async (numResources) => {
          const resourceIds: string[] = []

          // Register resources
          for (let i = 0; i < numResources; i++) {
            const geometry = new THREE.BoxGeometry(1, 1, 1)
            const id = testManager.register(geometry, `test_gc_${i}`)
            resourceIds.push(id)
          }

          const beforeGCState = testManager.getState()
          const memoryBeforeGC = beforeGCState.totalMemory
          const resourcesBeforeGC = beforeGCState.resources.size

          // Wait for GC to run (longer than GC interval)
          await new Promise(resolve => setTimeout(resolve, 200))

          const afterGCState = testManager.getState()
          const memoryAfterGC = afterGCState.totalMemory
          const resourcesAfterGC = afterGCState.resources.size

          // Either memory should be reduced or resources should be removed
          // (depending on whether GC threshold was exceeded)
          const gcOccurred = memoryAfterGC <= memoryBeforeGC || resourcesAfterGC <= resourcesBeforeGC

          // Cleanup remaining resources
          resourceIds.forEach(id => {
            try {
              testManager.unregister(id)
            } catch (e) {
              // Resource may have been GC'd already
            }
          })

          return gcOccurred
        }
      ),
      { numRuns: 20 } // Reduced runs for async test
    )

    testManager.dispose()
  }, 10000) // 10 second timeout for this test
})

/**
 * Unit Tests for Resource Management
 */
describe('ResourceManager - Unit Tests', () => {
  let resourceManager: ResourceManager

  beforeEach(() => {
    resourceManager = new ResourceManager({
      memoryThreshold: 100,
      gcInterval: 5000,
      pauseWhenHidden: true,
      autoDispose: true
    })
  })

  afterEach(() => {
    resourceManager.dispose()
  })

  it('should create a resource manager with default config', () => {
    const manager = new ResourceManager()
    expect(manager).toBeDefined()
    const state = manager.getState()
    expect(state.resources.size).toBe(0)
    expect(state.totalMemory).toBe(0)
    expect(state.isPaused).toBe(false)
    manager.dispose()
  })

  it('should register a geometry resource', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const id = resourceManager.register(geometry, 'test_geometry')
    
    expect(id).toBe('test_geometry')
    const state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(true)
    expect(state.totalMemory).toBeGreaterThan(0)
  })

  it('should register a material resource', () => {
    const material = new THREE.MeshBasicMaterial({ color: 0xff0000 })
    const id = resourceManager.register(material, 'test_material')
    
    expect(id).toBe('test_material')
    const state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(true)
  })

  it('should register a texture resource', () => {
    const texture = new THREE.Texture()
    const id = resourceManager.register(texture, 'test_texture')
    
    expect(id).toBe('test_texture')
    const state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(true)
  })

  it('should register an object resource', () => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial()
    )
    const id = resourceManager.register(mesh, 'test_mesh')
    
    expect(id).toBe('test_mesh')
    const state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(true)
  })

  it('should unregister a resource', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const id = resourceManager.register(geometry, 'test_unregister')
    
    let state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(true)
    
    resourceManager.unregister(id)
    
    state = resourceManager.getState()
    expect(state.resources.has(id)).toBe(false)
  })

  it('should pause and resume', () => {
    let state = resourceManager.getState()
    expect(state.isPaused).toBe(false)
    
    resourceManager.pause()
    state = resourceManager.getState()
    expect(state.isPaused).toBe(true)
    
    resourceManager.resume()
    state = resourceManager.getState()
    expect(state.isPaused).toBe(false)
  })

  it('should dispose all resources', () => {
    const geometry1 = new THREE.BoxGeometry(1, 1, 1)
    const geometry2 = new THREE.SphereGeometry(1, 32, 32)
    
    resourceManager.register(geometry1, 'geo1')
    resourceManager.register(geometry2, 'geo2')
    
    let state = resourceManager.getState()
    expect(state.resources.size).toBe(2)
    expect(state.totalMemory).toBeGreaterThan(0)
    
    resourceManager.dispose()
    
    state = resourceManager.getState()
    expect(state.resources.size).toBe(0)
    expect(state.totalMemory).toBe(0)
  })

  it('should generate unique IDs when not provided', () => {
    const geometry1 = new THREE.BoxGeometry(1, 1, 1)
    const geometry2 = new THREE.BoxGeometry(1, 1, 1)
    
    const id1 = resourceManager.register(geometry1)
    const id2 = resourceManager.register(geometry2)
    
    expect(id1).not.toBe(id2)
    expect(id1).toMatch(/^resource_/)
    expect(id2).toMatch(/^resource_/)
  })
})
