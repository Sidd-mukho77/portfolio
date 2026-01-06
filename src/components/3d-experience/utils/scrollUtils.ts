import type { ScrollState } from '../types'

/**
 * Calculate section transition based on scroll progress and direction
 */
export interface SectionTransitionResult {
  isSmooth: boolean
  sectionIsCorrect: boolean
  stateIsValid: boolean
  newSection: ScrollState['currentSection']
  transitionProgress: number
}

export function calculateSectionTransition(
  scrollProgress: number,
  scrollDirection: 'up' | 'down',
  currentSection: ScrollState['currentSection'] = 'main'
): SectionTransitionResult {
  // Validate inputs
  if (!Number.isFinite(scrollProgress) || scrollProgress < 0 || scrollProgress > 1) {
    return {
      isSmooth: false,
      sectionIsCorrect: false,
      stateIsValid: false,
      newSection: currentSection,
      transitionProgress: 0,
    }
  }

  // Define section thresholds
  const MAIN_TO_TRANSITION = 0.3
  const TRANSITION_TO_MODEL = 0.7
  
  let newSection: ScrollState['currentSection'] = currentSection
  let transitionProgress = 0
  
  // Determine new section based on scroll progress
  if (scrollProgress < MAIN_TO_TRANSITION) {
    newSection = 'main'
    transitionProgress = scrollProgress / MAIN_TO_TRANSITION
  } else if (scrollProgress < TRANSITION_TO_MODEL) {
    newSection = 'transition'
    transitionProgress = (scrollProgress - MAIN_TO_TRANSITION) / (TRANSITION_TO_MODEL - MAIN_TO_TRANSITION)
  } else {
    newSection = 'model'
    transitionProgress = (scrollProgress - TRANSITION_TO_MODEL) / (1 - TRANSITION_TO_MODEL)
  }

  // Validate section progression based on direction
  const sectionOrder = ['main', 'transition', 'model']
  const currentIndex = sectionOrder.indexOf(currentSection)
  const newIndex = sectionOrder.indexOf(newSection)
  
  let sectionIsCorrect = true
  if (scrollDirection === 'down' && newIndex < currentIndex) {
    sectionIsCorrect = false
  } else if (scrollDirection === 'up' && newIndex > currentIndex) {
    sectionIsCorrect = false
  }

  return {
    isSmooth: true,
    sectionIsCorrect,
    stateIsValid: true,
    newSection,
    transitionProgress: Math.max(0, Math.min(1, transitionProgress)),
  }
}

/**
 * Calculate next annotation based on current annotation and scroll delta
 */
export function calculateNextAnnotation(
  currentAnnotation: number,
  scrollDelta: number,
  totalAnnotations: number = 5
): number {
  // Handle invalid inputs
  if (totalAnnotations <= 0 || !Number.isFinite(currentAnnotation) || !Number.isFinite(scrollDelta)) {
    return 0
  }
  
  // Normalize scroll delta to annotation steps
  const sensitivity = 0.1 // How much scroll needed to change annotation
  const annotationChange = Math.round(scrollDelta / sensitivity)
  
  const nextAnnotation = currentAnnotation + annotationChange
  
  // Clamp to valid range
  return Math.max(0, Math.min(totalAnnotations - 1, nextAnnotation))
}

/**
 * Normalize scroll progress to 0-1 range
 */
export function normalizeScrollProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  // Handle invalid inputs
  if (!Number.isFinite(scrollTop) || !Number.isFinite(scrollHeight) || !Number.isFinite(clientHeight)) {
    return 0
  }
  
  if (scrollHeight <= clientHeight) return 0
  
  const maxScroll = scrollHeight - clientHeight
  return Math.max(0, Math.min(1, scrollTop / maxScroll))
}

/**
 * Calculate smooth easing for transitions
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * Validate scroll state for consistency
 */
export function validateScrollState(state: ScrollState): boolean {
  return (
    state.scrollProgress >= 0 &&
    state.scrollProgress <= 1 &&
    state.modelProgress >= 0 &&
    state.modelProgress <= 1 &&
    state.currentAnnotation >= 0 &&
    ['main', 'transition', 'model'].includes(state.currentSection)
  )
}