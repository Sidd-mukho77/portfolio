import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraControllerProps, CameraState } from './types'

// Default easing function - smooth ease in/out
const defaultEasing = (t: number): number => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * CameraController component for smooth camera transitions
 * Implements Requirements 3.2, 4.2, 4.3 - smooth camera animations
 */
export const CameraController: React.FC<CameraControllerProps> = ({
  targetPosition,
  targetLookAt,
  transitionDuration,
  easing = defaultEasing,
}) => {
  const { camera } = useThree()
  const startPositionRef = useRef<THREE.Vector3>(new THREE.Vector3())
  const startLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3())
  const progressRef = useRef(0)
  const isTransitioningRef = useRef(false)
  const lastTargetRef = useRef<{ position: THREE.Vector3; lookAt: THREE.Vector3 } | null>(null)

  // Detect target changes and start transition
  useEffect(() => {
    const hasPositionChanged = !lastTargetRef.current || 
      !lastTargetRef.current.position.equals(targetPosition)
    const hasLookAtChanged = !lastTargetRef.current || 
      !lastTargetRef.current.lookAt.equals(targetLookAt)

    if (hasPositionChanged || hasLookAtChanged) {
      // Store current camera state as start point
      startPositionRef.current.copy(camera.position)
      
      // Calculate current look-at point
      const direction = new THREE.Vector3()
      camera.getWorldDirection(direction)
      startLookAtRef.current.copy(camera.position).add(direction.multiplyScalar(10))
      
      // Reset progress and start transition
      progressRef.current = 0
      isTransitioningRef.current = true
      
      // Update last target reference
      lastTargetRef.current = {
        position: targetPosition.clone(),
        lookAt: targetLookAt.clone()
      }
    }
  }, [targetPosition, targetLookAt, camera])

  // Animate camera on each frame
  useFrame((_, delta) => {
    if (!isTransitioningRef.current) return

    // Update progress based on transition duration
    const progressIncrement = delta / transitionDuration
    progressRef.current = Math.min(1, progressRef.current + progressIncrement)

    // Apply easing to progress
    const easedProgress = easing(progressRef.current)

    // Interpolate position
    const newPosition = new THREE.Vector3().lerpVectors(
      startPositionRef.current,
      targetPosition,
      easedProgress
    )
    camera.position.copy(newPosition)

    // Interpolate look-at target
    const newLookAt = new THREE.Vector3().lerpVectors(
      startLookAtRef.current,
      targetLookAt,
      easedProgress
    )
    camera.lookAt(newLookAt)

    // Check if transition is complete
    if (progressRef.current >= 1) {
      isTransitioningRef.current = false
      // Ensure final position is exact
      camera.position.copy(targetPosition)
      camera.lookAt(targetLookAt)
    }
  })

  return null // This is a controller component, no visual output
}

/**
 * Hook for camera state management
 */
export function useCameraState(): CameraState {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3())

  // Calculate current look-at point
  const direction = new THREE.Vector3()
  camera.getWorldDirection(direction)
  lookAtRef.current.copy(camera.position).add(direction.multiplyScalar(10))

  return {
    position: camera.position.clone(),
    lookAt: lookAtRef.current.clone(),
    isTransitioning: false,
    progress: 1
  }
}