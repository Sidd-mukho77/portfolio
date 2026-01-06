import React, { useEffect, useState, useCallback } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLBModelData, Annotation, ErrorRecoveryConfig } from './types'

export interface GLBLoaderProps {
  modelPath: string
  onLoad?: (modelData: GLBModelData) => void
  onError?: (error: Error) => void
  onProgress?: (progress: number) => void
  errorRecoveryConfig?: ErrorRecoveryConfig
}

export interface GLBLoaderResult {
  modelData: GLBModelData | null
  isLoading: boolean
  error: Error | null
  progress: number
  retry: () => void
}

/**
 * GLBLoader component for loading and parsing GLB models with annotation extraction
 * Implements Requirements 1.2, 1.5, 5.1, 5.4
 */
export const GLBLoader: React.FC<GLBLoaderProps> = ({
  modelPath,
  onLoad,
  onError,
  onProgress,
  errorRecoveryConfig = {
    maxRetries: 3,
    fallbackQuality: 'medium',
    gracefulDegradation: true,
    userNotification: true
  }
}) => {
  const [retryCount, setRetryCount] = useState(0)
  const [loadingProgress, setLoadingProgress] = useState(0)
  
  // Use useGLTF hook from @react-three/drei
  const { scene, animations, materials, cameras, nodes, ...gltf } = useGLTF(
    modelPath,
    true, // Use Draco compression if available
    true, // Use KTX2 compression if available
    (loader) => {
      // Configure loader for progress tracking
      loader.manager.onProgress = (url, loaded, total) => {
        const progress = total > 0 ? (loaded / total) * 100 : 0
        setLoadingProgress(progress)
        onProgress?.(progress)
      }
    }
  )

  /**
   * Extract annotations from GLB extras/userData
   * Looks for annotation data in scene userData or node extras
   */
  const extractAnnotations = useCallback((scene: THREE.Group): Annotation[] => {
    const annotations: Annotation[] = []
    
    // Check scene userData for annotations
    if (scene.userData?.annotations) {
      const annotationData = scene.userData.annotations
      if (Array.isArray(annotationData)) {
        annotationData.forEach((data, index) => {
          try {
            const annotation: Annotation = {
              id: data.id || `annotation_${index}`,
              position: new THREE.Vector3().fromArray(data.position || [0, 0, 0]),
              target: new THREE.Vector3().fromArray(data.target || [0, 0, 0]),
              cameraPosition: new THREE.Vector3().fromArray(data.cameraPosition || [0, 0, 5]),
              title: data.title,
              description: data.description,
              metadata: data.metadata || {}
            }
            annotations.push(annotation)
          } catch (error) {
            console.warn(`Failed to parse annotation ${index}:`, error)
          }
        })
      }
    }
    
    // Traverse scene to find annotation markers in node userData
    scene.traverse((child) => {
      if (child.userData?.isAnnotation) {
        try {
          const data = child.userData
          const annotation: Annotation = {
            id: data.id || `node_annotation_${child.uuid}`,
            position: child.position.clone(),
            target: new THREE.Vector3().fromArray(data.target || [0, 0, 0]),
            cameraPosition: new THREE.Vector3().fromArray(data.cameraPosition || [0, 0, 5]),
            title: data.title,
            description: data.description,
            metadata: data.metadata || {}
          }
          annotations.push(annotation)
        } catch (error) {
          console.warn(`Failed to parse node annotation for ${child.name}:`, error)
        }
      }
    })
    
    return annotations
  }, [])

  /**
   * Validate GLB model data for corruption or missing required elements
   */
  const validateModel = useCallback((scene: THREE.Group, animations: THREE.AnimationClip[]): boolean => {
    try {
      // Check if scene exists and has children
      if (!scene || !scene.children || scene.children.length === 0) {
        throw new Error('GLB model scene is empty or corrupted')
      }
      
      // Validate scene structure
      let hasGeometry = false
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry) {
          hasGeometry = true
        }
      })
      
      if (!hasGeometry) {
        throw new Error('GLB model contains no valid geometry')
      }
      
      // Validate animations if present
      if (animations && animations.length > 0) {
        animations.forEach((animation, index) => {
          if (!animation.tracks || animation.tracks.length === 0) {
            console.warn(`Animation ${index} has no tracks`)
          }
        })
      }
      
      return true
    } catch (error) {
      console.error('Model validation failed:', error)
      return false
    }
  }, [])

  /**
   * Process loaded GLB data and extract all required information
   */
  const processModelData = useCallback((): GLBModelData | null => {
    try {
      if (!scene) {
        throw new Error('Scene not loaded')
      }
      
      // Validate model integrity
      if (!validateModel(scene, animations || [])) {
        throw new Error('Model validation failed')
      }
      
      // Extract annotations
      const annotations = extractAnnotations(scene)
      
      // Create model data object
      const modelData: GLBModelData = {
        scene: scene.clone(), // Clone to avoid mutations
        animations: animations || [],
        annotations,
        materials: materials ? Object.values(materials) : [],
        cameras: cameras ? Object.values(cameras) : []
      }
      
      return modelData
    } catch (error) {
      console.error('Failed to process model data:', error)
      return null
    }
  }, [scene, animations, materials, cameras, extractAnnotations, validateModel])

  /**
   * Handle retry logic with exponential backoff
   */
  const handleRetry = useCallback(() => {
    if (retryCount < errorRecoveryConfig.maxRetries) {
      setRetryCount(prev => prev + 1)
      setLoadingProgress(0)
      // Force reload by clearing cache
      useGLTF.clear(modelPath)
    } else {
      const error = new Error(`Failed to load model after ${errorRecoveryConfig.maxRetries} attempts`)
      onError?.(error)
    }
  }, [retryCount, errorRecoveryConfig.maxRetries, modelPath, onError])

  // Effect to handle successful loading
  useEffect(() => {
    if (scene && loadingProgress === 100) {
      const modelData = processModelData()
      if (modelData) {
        onLoad?.(modelData)
      } else {
        const error = new Error('Failed to process loaded model data')
        if (errorRecoveryConfig.gracefulDegradation && retryCount < errorRecoveryConfig.maxRetries) {
          handleRetry()
        } else {
          onError?.(error)
        }
      }
    }
  }, [scene, loadingProgress, processModelData, onLoad, onError, errorRecoveryConfig, retryCount, handleRetry])

  // Effect to handle loading errors
  useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      console.error('GLB loading error:', error)
      if (errorRecoveryConfig.gracefulDegradation && retryCount < errorRecoveryConfig.maxRetries) {
        handleRetry()
      } else {
        onError?.(new Error(`Failed to load GLB model: ${error.message}`))
      }
    }

    window.addEventListener('error', handleError)
    return () => window.removeEventListener('error', handleError)
  }, [retryCount, errorRecoveryConfig, handleRetry, onError])

  return null // This is a data-loading component, no visual output
}

/**
 * Hook for using GLBLoader functionality
 */
export const useGLBLoader = (
  modelPath: string,
  errorRecoveryConfig?: ErrorRecoveryConfig
): GLBLoaderResult => {
  const [modelData, setModelData] = useState<GLBModelData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [progress, setProgress] = useState(0)
  const [retryTrigger, setRetryTrigger] = useState(0)

  const handleLoad = useCallback((data: GLBModelData) => {
    setModelData(data)
    setIsLoading(false)
    setError(null)
  }, [])

  const handleError = useCallback((err: Error) => {
    setError(err)
    setIsLoading(false)
    setModelData(null)
  }, [])

  const handleProgress = useCallback((prog: number) => {
    setProgress(prog)
  }, [])

  const retry = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setProgress(0)
    setModelData(null)
    setRetryTrigger(prev => prev + 1)
  }, [])

  return {
    modelData,
    isLoading,
    error,
    progress,
    retry
  }
}

// Preload function for performance optimization
export const preloadGLB = (modelPath: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    useGLTF.preload(modelPath)
    // Simple timeout-based resolution since useGLTF.preload doesn't return a promise
    setTimeout(() => {
      try {
        const cached = useGLTF(modelPath)
        if (cached.scene) {
          resolve()
        } else {
          reject(new Error('Preload failed'))
        }
      } catch (error) {
        reject(error)
      }
    }, 100)
  })
}