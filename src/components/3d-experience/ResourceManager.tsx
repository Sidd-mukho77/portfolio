import { useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'

export interface ResourceManagerConfig {
  memoryThreshold: number // MB
  gcInterval: number // milliseconds
  pauseWhenHidden: boolean
  autoDispose: boolean
}

export interface ManagedResource {
  id: string
  resource: THREE.Object3D | THREE.Material | THREE.Texture | THREE.BufferGeometry
  type: 'object' | 'material' | 'texture' | 'geometry'
  size: number // estimated size in bytes
  lastUsed: number // timestamp
}

export interface ResourceManagerState {
  resources: Map<string, ManagedResource>
  totalMemory: number
  isPaused: boolean
  gcCount: number
}

/**
 * ResourceManager - Manages Three.js resources and prevents memory leaks
 * Implements Requirements 6.4, 6.5
 */
export class ResourceManager {
  private resources: Map<string, ManagedResource> = new Map()
  private config: ResourceManagerConfig
  private gcIntervalId: number | null = null
  private isPaused: boolean = false
  private totalMemory: number = 0
  private gcCount: number = 0

  constructor(config: Partial<ResourceManagerConfig> = {}) {
    this.config = {
      memoryThreshold: config.memoryThreshold || 100, // 100 MB default
      gcInterval: config.gcInterval || 30000, // 30 seconds default
      pauseWhenHidden: config.pauseWhenHidden !== false,
      autoDispose: config.autoDispose !== false
    }

    // Start automatic garbage collection
    this.startGC()

    // Setup visibility change listener for pause/resume
    if (this.config.pauseWhenHidden) {
      this.setupVisibilityListener()
    }
  }

  /**
   * Register a Three.js resource for management
   */
  register(resource: THREE.Object3D | THREE.Material | THREE.Texture | THREE.BufferGeometry, id?: string): string {
    const resourceId = id || this.generateId()
    const type = this.getResourceType(resource)
    const size = this.estimateSize(resource, type)

    const managedResource: ManagedResource = {
      id: resourceId,
      resource,
      type,
      size,
      lastUsed: Date.now()
    }

    this.resources.set(resourceId, managedResource)
    this.totalMemory += size

    return resourceId
  }

  /**
   * Unregister and dispose a resource
   */
  unregister(id: string): void {
    const managedResource = this.resources.get(id)
    if (managedResource) {
      this.disposeResource(managedResource)
      this.totalMemory -= managedResource.size
      this.resources.delete(id)
    }
  }

  /**
   * Mark a resource as recently used
   */
  touch(id: string): void {
    const resource = this.resources.get(id)
    if (resource) {
      resource.lastUsed = Date.now()
    }
  }

  /**
   * Dispose a specific resource
   */
  private disposeResource(managedResource: ManagedResource): void {
    const { resource, type } = managedResource

    try {
      switch (type) {
        case 'object':
          this.disposeObject(resource as THREE.Object3D)
          break
        case 'material':
          this.disposeMaterial(resource as THREE.Material)
          break
        case 'texture':
          this.disposeTexture(resource as THREE.Texture)
          break
        case 'geometry':
          this.disposeGeometry(resource as THREE.BufferGeometry)
          break
      }
    } catch (error) {
      console.error(`Failed to dispose resource ${managedResource.id}:`, error)
    }
  }

  /**
   * Dispose a Three.js Object3D and its children
   */
  private disposeObject(object: THREE.Object3D): void {
    // Check if object exists and has traverse method
    if (!object || typeof object.traverse !== 'function') {
      return
    }

    object.traverse((child) => {
      // Dispose geometries
      if ((child as any).geometry) {
        (child as any).geometry.dispose()
      }

      // Dispose materials
      if ((child as any).material) {
        const material = (child as any).material
        if (Array.isArray(material)) {
          material.forEach(mat => this.disposeMaterial(mat))
        } else {
          this.disposeMaterial(material)
        }
      }

      // Remove from parent
      if (child.parent) {
        child.parent.remove(child)
      }
    })

    // Clear the object if it has the clear method
    if (typeof object.clear === 'function') {
      object.clear()
    }
  }

  /**
   * Dispose a Three.js Material
   */
  private disposeMaterial(material: THREE.Material): void {
    // Dispose textures in material
    Object.keys(material).forEach(key => {
      const value = (material as any)[key]
      if (value && value.isTexture) {
        value.dispose()
      }
    })

    // Dispose the material itself
    material.dispose()
  }

  /**
   * Dispose a Three.js Texture
   */
  private disposeTexture(texture: THREE.Texture): void {
    texture.dispose()
  }

  /**
   * Dispose a Three.js BufferGeometry
   */
  private disposeGeometry(geometry: THREE.BufferGeometry): void {
    geometry.dispose()
  }

  /**
   * Estimate the memory size of a resource
   */
  private estimateSize(resource: any, type: string): number {
    let size = 0

    switch (type) {
      case 'geometry':
        const geometry = resource as THREE.BufferGeometry
        const attributes = geometry.attributes
        for (const key in attributes) {
          const attribute = attributes[key]
          size += attribute.array.byteLength
        }
        if (geometry.index) {
          size += geometry.index.array.byteLength
        }
        break

      case 'texture':
        const texture = resource as THREE.Texture
        if (texture.image) {
          const width = texture.image.width || 512
          const height = texture.image.height || 512
          const bytesPerPixel = 4 // RGBA
          size = width * height * bytesPerPixel
        }
        break

      case 'material':
        size = 1024 // Rough estimate for material
        break

      case 'object':
        // Traverse and sum up all geometries and materials
        resource.traverse((child: any) => {
          if (child.geometry) {
            size += this.estimateSize(child.geometry, 'geometry')
          }
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat: any) => {
                size += this.estimateSize(mat, 'material')
              })
            } else {
              size += this.estimateSize(child.material, 'material')
            }
          }
        })
        break
    }

    return size
  }

  /**
   * Get the type of a Three.js resource
   */
  private getResourceType(resource: any): 'object' | 'material' | 'texture' | 'geometry' {
    if (resource.isBufferGeometry) return 'geometry'
    if (resource.isMaterial) return 'material'
    if (resource.isTexture) return 'texture'
    if (resource.isObject3D) return 'object'
    return 'object' // default
  }

  /**
   * Generate a unique ID for a resource
   */
  private generateId(): string {
    return `resource_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Start automatic garbage collection
   */
  private startGC(): void {
    if (this.gcIntervalId !== null) return

    this.gcIntervalId = window.setInterval(() => {
      this.runGarbageCollection()
    }, this.config.gcInterval)
  }

  /**
   * Stop automatic garbage collection
   */
  private stopGC(): void {
    if (this.gcIntervalId !== null) {
      clearInterval(this.gcIntervalId)
      this.gcIntervalId = null
    }
  }

  /**
   * Run garbage collection to free unused resources
   */
  private runGarbageCollection(): void {
    if (this.isPaused) return

    const now = Date.now()
    const maxAge = 60000 // 60 seconds
    const resourcesToRemove: string[] = []

    // Check if we're over memory threshold
    const memoryMB = this.totalMemory / (1024 * 1024)
    const isOverThreshold = memoryMB > this.config.memoryThreshold

    // Find resources to dispose
    this.resources.forEach((resource, id) => {
      const age = now - resource.lastUsed
      
      // Remove old unused resources or if over memory threshold
      if (age > maxAge || isOverThreshold) {
        resourcesToRemove.push(id)
      }
    })

    // Dispose resources
    resourcesToRemove.forEach(id => {
      this.unregister(id)
    })

    if (resourcesToRemove.length > 0) {
      this.gcCount++
      console.log(`GC: Disposed ${resourcesToRemove.length} resources. Total memory: ${(this.totalMemory / (1024 * 1024)).toFixed(2)} MB`)
    }

    // Trigger browser garbage collection if available
    if (isOverThreshold && (window as any).gc) {
      try {
        (window as any).gc()
      } catch (e) {
        // Ignore if gc is not available
      }
    }
  }

  /**
   * Setup visibility change listener for pause/resume
   */
  private setupVisibilityListener(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause()
      } else {
        this.resume()
      }
    })
  }

  /**
   * Pause resource management (stop GC, mark as paused)
   */
  pause(): void {
    this.isPaused = true
    this.stopGC()
  }

  /**
   * Resume resource management (restart GC, mark as active)
   */
  resume(): void {
    this.isPaused = false
    this.startGC()
  }

  /**
   * Get current state
   */
  getState(): ResourceManagerState {
    return {
      resources: new Map(this.resources),
      totalMemory: this.totalMemory,
      isPaused: this.isPaused,
      gcCount: this.gcCount
    }
  }

  /**
   * Dispose all resources and cleanup
   */
  dispose(): void {
    this.stopGC()

    // Dispose all resources
    this.resources.forEach((resource) => {
      this.disposeResource(resource)
    })

    this.resources.clear()
    this.totalMemory = 0
  }
}

/**
 * React hook for using ResourceManager
 */
export function useResourceManager(config?: Partial<ResourceManagerConfig>) {
  const managerRef = useRef<ResourceManager | null>(null)

  useEffect(() => {
    // Create resource manager
    managerRef.current = new ResourceManager(config)

    // Cleanup on unmount
    return () => {
      if (managerRef.current) {
        managerRef.current.dispose()
        managerRef.current = null
      }
    }
  }, []) // Empty deps - only create once

  const register = useCallback((resource: THREE.Object3D | THREE.Material | THREE.Texture | THREE.BufferGeometry, id?: string) => {
    return managerRef.current?.register(resource, id) || ''
  }, [])

  const unregister = useCallback((id: string) => {
    managerRef.current?.unregister(id)
  }, [])

  const touch = useCallback((id: string) => {
    managerRef.current?.touch(id)
  }, [])

  const pause = useCallback(() => {
    managerRef.current?.pause()
  }, [])

  const resume = useCallback(() => {
    managerRef.current?.resume()
  }, [])

  const getState = useCallback(() => {
    return managerRef.current?.getState() || {
      resources: new Map(),
      totalMemory: 0,
      isPaused: false,
      gcCount: 0
    }
  }, [])

  return {
    register,
    unregister,
    touch,
    pause,
    resume,
    getState,
    manager: managerRef.current
  }
}
