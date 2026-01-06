import React from 'react'
import type { UIOverlayProps } from './types'
import { cn } from '@/lib/utils'

// Loading Indicator Component
const LoadingIndicator: React.FC<{ progress?: number; message?: string }> = ({
  progress,
  message = 'Loading 3D Model...',
}) => {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
      <div className="flex flex-col items-center gap-4 p-8 rounded-lg glass-effect pointer-events-auto">
        {/* Spinner */}
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 border-4 border-muted rounded-full" />
          <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
        
        {/* Loading Message */}
        <p className="text-sm font-medium text-foreground">{message}</p>
        
        {/* Progress Bar */}
        {progress !== undefined && (
          <div className="w-48 h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress)).toFixed(2)}%` }}
            />
          </div>
        )}
        
        {/* Progress Percentage */}
        {progress !== undefined && (
          <p className="text-xs text-muted-foreground">
            {Math.round(Math.min(100, Math.max(0, progress)))}%
          </p>
        )}
      </div>
    </div>
  )
}

// Error Fallback Component
const ErrorFallback: React.FC<{ error: Error; onRetry?: () => void }> = ({
  error,
  onRetry,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/90 backdrop-blur-sm">
      <div className="max-w-md p-8 rounded-lg glass-effect border border-destructive/50">
        {/* Error Icon */}
        <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/20">
          <svg
            className="w-8 h-8 text-destructive"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        
        {/* Error Title */}
        <h3 className="text-lg font-semibold text-center text-foreground mb-2">
          Failed to Load 3D Model
        </h3>
        
        {/* Error Message */}
        <p className="text-sm text-center text-muted-foreground mb-6">
          {error.message || 'An unexpected error occurred while loading the model.'}
        </p>
        
        {/* Action Buttons */}
        <div className="flex gap-3 justify-center">
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
            >
              Try Again
            </button>
          )}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-4 py-2 text-sm font-medium text-foreground bg-muted rounded-md hover:bg-muted/80 transition-colors"
          >
            Return to Top
          </button>
        </div>
      </div>
    </div>
  )
}

// Annotation Display Component
const AnnotationDisplay: React.FC<{
  annotation: {
    title?: string
    description?: string
    id: string
  }
  isVisible: boolean
}> = ({ annotation, isVisible }) => {
  if (!isVisible || (!annotation.title && !annotation.description)) {
    return null
  }

  return (
    <div
      className={cn(
        'fixed bottom-8 left-1/2 -translate-x-1/2 max-w-lg w-full mx-4 p-6 rounded-lg glass-effect border border-primary/30 transition-all duration-500',
        isVisible
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-4 pointer-events-none'
      )}
    >
      {/* Annotation Title */}
      {annotation.title && (
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {annotation.title}
        </h3>
      )}
      
      {/* Annotation Description */}
      {annotation.description && (
        <p className="text-sm text-muted-foreground leading-relaxed">
          {annotation.description}
        </p>
      )}
      
      {/* Annotation ID Badge */}
      <div className="mt-3 inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-primary/20 text-primary border border-primary/30">
        {annotation.id}
      </div>
    </div>
  )
}

// Navigation Hints Component
const NavigationHints: React.FC<{ show: boolean }> = ({ show }) => {
  if (!show) return null

  return (
    <div className="fixed bottom-8 right-8 flex flex-col gap-2 animate-fade-in">
      {/* Scroll Hint */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-lg glass-effect border border-muted text-sm text-muted-foreground">
        <svg
          className="w-4 h-4 animate-bounce"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 14l-7 7m0 0l-7-7m7 7V3"
          />
        </svg>
        <span>Scroll to explore</span>
      </div>
    </div>
  )
}

// Main UIOverlay Component
export const UIOverlay: React.FC<UIOverlayProps> = ({
  isLoading,
  currentAnnotation,
  loadingProgress,
  error,
}) => {
  const [showHints, setShowHints] = React.useState(true)

  // Hide hints after 5 seconds
  React.useEffect(() => {
    if (!isLoading && !error) {
      const timer = setTimeout(() => setShowHints(false), 5000)
      return () => clearTimeout(timer)
    }
  }, [isLoading, error])

  return (
    <>
      {/* Loading State */}
      {isLoading && (
        <LoadingIndicator
          progress={loadingProgress}
          message="Loading 3D Model..."
        />
      )}

      {/* Error State */}
      {error && <ErrorFallback error={error} />}

      {/* Annotation Display */}
      {!isLoading && !error && currentAnnotation && (
        <AnnotationDisplay
          annotation={currentAnnotation}
          isVisible={true}
        />
      )}

      {/* Navigation Hints */}
      {!isLoading && !error && <NavigationHints show={showHints} />}
    </>
  )
}