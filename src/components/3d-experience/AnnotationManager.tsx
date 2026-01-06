import React, { useEffect, useState } from 'react'
import type { AnnotationManagerProps, Annotation } from './types'

/**
 * AnnotationManager handles the display and highlighting of annotations
 * based on the current scroll position and active annotation index
 */
export const AnnotationManager: React.FC<AnnotationManagerProps> = ({
  annotations,
  currentIndex,
  onAnnotationChange,
}) => {
  const [activeAnnotation, setActiveAnnotation] = useState<Annotation | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  // Update active annotation when index changes
  useEffect(() => {
    if (annotations.length > 0 && currentIndex >= 0 && currentIndex < annotations.length) {
      const annotation = annotations[currentIndex]
      setActiveAnnotation(annotation)
      setIsVisible(true)
      onAnnotationChange?.(annotation, currentIndex)
    } else {
      setActiveAnnotation(null)
      setIsVisible(false)
    }
  }, [currentIndex, annotations, onAnnotationChange])

  // Don't render if no active annotation
  if (!activeAnnotation || !isVisible) {
    return null
  }

  return (
    <div 
      className="annotation-manager absolute top-8 left-8 max-w-md z-10"
      data-testid="annotation-display"
      data-annotation-id={activeAnnotation.id}
    >
      <div className="bg-black bg-opacity-75 backdrop-blur-sm rounded-lg p-6 text-white">
        {/* Annotation Title */}
        {activeAnnotation.title && (
          <h3 
            className="text-xl font-semibold mb-2"
            data-testid="annotation-title"
          >
            {activeAnnotation.title}
          </h3>
        )}
        
        {/* Annotation Description */}
        {activeAnnotation.description && (
          <p 
            className="text-sm text-gray-300 leading-relaxed"
            data-testid="annotation-description"
          >
            {activeAnnotation.description}
          </p>
        )}
        
        {/* Annotation Counter */}
        <div 
          className="mt-4 text-xs text-gray-400"
          data-testid="annotation-counter"
        >
          {currentIndex + 1} / {annotations.length}
        </div>
      </div>
    </div>
  )
}

/**
 * Utility function to check if an annotation should be highlighted
 * based on the current index
 */
export function isAnnotationActive(
  annotationIndex: number,
  currentIndex: number,
  totalAnnotations: number
): boolean {
  // Validate inputs
  if (annotationIndex < 0 || currentIndex < 0 || totalAnnotations <= 0) {
    return false
  }
  
  // Check if indices are within bounds
  if (annotationIndex >= totalAnnotations || currentIndex >= totalAnnotations) {
    return false
  }
  
  // Annotation is active if its index matches the current index
  return annotationIndex === currentIndex
}

/**
 * Utility function to get the next annotation index based on scroll direction
 */
export function getNextAnnotationIndex(
  currentIndex: number,
  scrollDelta: number,
  totalAnnotations: number,
  loopBehavior: 'loop' | 'clamp' = 'loop'
): number {
  if (totalAnnotations <= 0) return 0
  
  // Determine direction
  const direction = scrollDelta > 0 ? 1 : scrollDelta < 0 ? -1 : 0
  
  if (direction === 0) return currentIndex
  
  let nextIndex = currentIndex + direction
  
  if (loopBehavior === 'loop') {
    // Loop around
    if (nextIndex < 0) {
      nextIndex = totalAnnotations - 1
    } else if (nextIndex >= totalAnnotations) {
      nextIndex = 0
    }
  } else {
    // Clamp to bounds
    nextIndex = Math.max(0, Math.min(nextIndex, totalAnnotations - 1))
  }
  
  return nextIndex
}