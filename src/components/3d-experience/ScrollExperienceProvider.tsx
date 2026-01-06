import { createContext, useContext, useReducer, useEffect, useRef, useCallback } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import type { 
  ScrollExperienceProviderProps, 
  ScrollExperienceState,
  PerformanceMetrics,
  ScrollSection
} from './types'
import { 
  calculateSectionTransition, 
  easeInOutCubic 
} from './utils/scrollUtils'

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)

// Context for scroll experience state
interface ScrollExperienceContextType {
  state: ScrollExperienceState
  updateScrollProgress: (progress: number) => void
  updateSection: (section: 'main' | 'transition' | 'model') => void
  updateModelState: (updates: Partial<ScrollExperienceState['modelState']>) => void
  updatePerformance: (metrics: PerformanceMetrics) => void
  updateScrollDirection: (direction: 'up' | 'down' | 'none') => void
  updateScrollVelocity: (velocity: number) => void
  saveScrollPosition: (section: 'main' | 'transition' | 'model', scrollY: number) => void
  restoreScrollPosition: (section: 'main' | 'transition' | 'model', smooth?: boolean) => void
}

const ScrollExperienceContext = createContext<ScrollExperienceContextType | null>(null)

// Action types for state management
type ScrollAction = 
  | { type: 'UPDATE_SCROLL_PROGRESS'; payload: number }
  | { type: 'UPDATE_SECTION'; payload: 'main' | 'transition' | 'model' }
  | { type: 'UPDATE_MODEL_STATE'; payload: Partial<ScrollExperienceState['modelState']> }
  | { type: 'UPDATE_PERFORMANCE'; payload: PerformanceMetrics }
  | { type: 'SET_SECTIONS'; payload: ScrollExperienceState['sections'] }
  | { type: 'UPDATE_SCROLL_DIRECTION'; payload: 'up' | 'down' | 'none' }
  | { type: 'UPDATE_SCROLL_VELOCITY'; payload: number }
  | { type: 'SAVE_SCROLL_POSITION'; payload: { section: 'main' | 'transition' | 'model'; scrollY: number } }
  | { type: 'RESTORE_SCROLL_POSITION'; payload: 'main' | 'transition' | 'model' }

// Initial state
const initialState: ScrollExperienceState = {
  sections: {
    main: {} as ScrollSection,
    transition: {} as ScrollSection,
    model: {} as ScrollSection,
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
        position: { x: 0, y: 0, z: 5 } as any,
        lookAt: { x: 0, y: 0, z: 0 } as any,
        isTransitioning: false,
        progress: 0
      },
      to: {
        position: { x: 0, y: 0, z: 5 } as any,
        lookAt: { x: 0, y: 0, z: 0 } as any,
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

// Reducer for state management
function scrollExperienceReducer(state: ScrollExperienceState, action: ScrollAction): ScrollExperienceState {
  switch (action.type) {
    case 'UPDATE_SCROLL_PROGRESS':
      return {
        ...state,
        globalProgress: action.payload,
        sectionProgress: calculateSectionProgress(action.payload, state.currentSection)
      }
    
    case 'UPDATE_SECTION':
      return {
        ...state,
        currentSection: action.payload,
        scrollPositionHistory: {
          ...state.scrollPositionHistory,
          lastSection: state.currentSection,
          timestamp: Date.now()
        }
      }
    
    case 'UPDATE_MODEL_STATE':
      return {
        ...state,
        modelState: {
          ...state.modelState,
          ...action.payload
        }
      }
    
    case 'UPDATE_PERFORMANCE':
      return {
        ...state,
        performance: action.payload
      }
    
    case 'SET_SECTIONS':
      return {
        ...state,
        sections: action.payload
      }
    
    case 'UPDATE_SCROLL_DIRECTION':
      return {
        ...state,
        scrollDirection: action.payload
      }
    
    case 'UPDATE_SCROLL_VELOCITY':
      return {
        ...state,
        scrollVelocity: action.payload
      }
    
    case 'SAVE_SCROLL_POSITION':
      return {
        ...state,
        scrollPositionHistory: {
          ...state.scrollPositionHistory,
          [action.payload.section]: action.payload.scrollY,
          lastSection: action.payload.section,
          timestamp: Date.now()
        }
      }
    
    case 'RESTORE_SCROLL_POSITION':
      // Restoration is handled by the effect, this just updates the state
      return {
        ...state,
        scrollPositionHistory: {
          ...state.scrollPositionHistory,
          lastSection: action.payload,
          timestamp: Date.now()
        }
      }
    
    default:
      return state
  }
}

// Utility function to calculate section progress
function calculateSectionProgress(globalProgress: number, currentSection: string): number {
  // Define section boundaries
  const sectionBoundaries = {
    main: [0, 0.3],
    transition: [0.3, 0.7],
    model: [0.7, 1.0]
  }
  
  const [start, end] = sectionBoundaries[currentSection as keyof typeof sectionBoundaries] || [0, 1]
  const sectionRange = end - start
  const adjustedProgress = Math.max(0, Math.min(1, (globalProgress - start) / sectionRange))
  
  return adjustedProgress
}

// Performance monitoring hook
function usePerformanceMonitor(updatePerformance: (metrics: PerformanceMetrics) => void) {
  const frameCountRef = useRef(0)
  const lastTimeRef = useRef(performance.now())
  const fpsHistoryRef = useRef<number[]>([])
  
  const measurePerformance = useCallback(() => {
    const now = performance.now()
    const deltaTime = now - lastTimeRef.current
    
    frameCountRef.current++
    
    // Calculate FPS every 60 frames
    if (frameCountRef.current >= 60) {
      const fps = Math.round(1000 / (deltaTime / 60))
      fpsHistoryRef.current.push(fps)
      
      // Keep only last 10 FPS measurements
      if (fpsHistoryRef.current.length > 10) {
        fpsHistoryRef.current.shift()
      }
      
      const avgFPS = fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length
      
      // Get memory usage if available
      const memoryUsage = (performance as any).memory?.usedJSHeapSize || 0
      
      updatePerformance({
        fps: Math.round(avgFPS),
        frameTime: deltaTime / 60,
        memoryUsage: memoryUsage / (1024 * 1024), // Convert to MB
        drawCalls: 0, // Will be updated by Three.js renderer
        triangles: 0   // Will be updated by Three.js renderer
      })
      
      frameCountRef.current = 0
    }
    
    lastTimeRef.current = now
  }, [updatePerformance])
  
  useEffect(() => {
    let animationId: number
    
    const animate = () => {
      measurePerformance()
      animationId = requestAnimationFrame(animate)
    }
    
    animationId = requestAnimationFrame(animate)
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId)
      }
    }
  }, [measurePerformance])
}

// Enhanced scroll direction and velocity tracking
function useScrollTrackingInternal() {
  const lastScrollY = useRef(0)
  const lastScrollTime = useRef(performance.now())
  const velocityHistory = useRef<number[]>([])
  
  const calculateScrollMetrics = useCallback((currentScrollY: number) => {
    const now = performance.now()
    const deltaY = currentScrollY - lastScrollY.current
    const deltaTime = now - lastScrollTime.current
    
    // Calculate direction
    let direction: 'up' | 'down' | 'none' = 'none'
    if (Math.abs(deltaY) > 1) { // Threshold to avoid micro-movements
      direction = deltaY > 0 ? 'down' : 'up'
    }
    
    // Calculate velocity (pixels per millisecond)
    const velocity = deltaTime > 0 ? Math.abs(deltaY) / deltaTime : 0
    
    // Smooth velocity with history
    velocityHistory.current.push(velocity)
    if (velocityHistory.current.length > 5) {
      velocityHistory.current.shift()
    }
    
    const smoothedVelocity = velocityHistory.current.reduce((a, b) => a + b, 0) / velocityHistory.current.length
    
    // Update refs
    lastScrollY.current = currentScrollY
    lastScrollTime.current = now
    
    return {
      direction,
      velocity: smoothedVelocity
    }
  }, [])
  
  return { calculateScrollMetrics }
}

// Scroll progress calculation utilities
export function calculateScrollProgress(element: HTMLElement): number {
  const rect = element.getBoundingClientRect()
  const windowHeight = window.innerHeight
  
  // Calculate how much of the element is visible
  const elementTop = rect.top
  const elementHeight = rect.height
  
  // Progress from 0 (element just entering viewport) to 1 (element fully passed)
  const progress = Math.max(0, Math.min(1, (windowHeight - elementTop) / (windowHeight + elementHeight)))
  
  return progress
}

export function normalizeScrollProgress(scrollY: number, startY: number, endY: number): number {
  const range = endY - startY
  if (range <= 0) return 0
  
  const progress = (scrollY - startY) / range
  return Math.max(0, Math.min(1, progress))
}

// Main ScrollExperienceProvider component
export function ScrollExperienceProvider({ 
  modelPath, 
  children, 
  onSectionChange 
}: ScrollExperienceProviderProps) {
  const [state, dispatch] = useReducer(scrollExperienceReducer, initialState)
  const scrollTriggerRefs = useRef<ScrollTrigger[]>([])
  const { calculateScrollMetrics } = useScrollTrackingInternal()
  const isRestoringRef = useRef(false)
  
  // Performance monitoring
  const updatePerformance = useCallback((metrics: PerformanceMetrics) => {
    dispatch({ type: 'UPDATE_PERFORMANCE', payload: metrics })
  }, [])
  
  usePerformanceMonitor(updatePerformance)
  
  // Save scroll position for current section
  const saveScrollPosition = useCallback((section: 'main' | 'transition' | 'model', scrollY: number) => {
    dispatch({ type: 'SAVE_SCROLL_POSITION', payload: { section, scrollY } })
    
    // Also save to sessionStorage for browser history integration
    try {
      const positionData = {
        section,
        scrollY,
        timestamp: Date.now()
      }
      sessionStorage.setItem('scroll-experience-position', JSON.stringify(positionData))
    } catch (e) {
      console.warn('Failed to save scroll position to sessionStorage:', e)
    }
  }, [])
  
  // Restore scroll position with smooth animation
  const restoreScrollPosition = useCallback((section: 'main' | 'transition' | 'model', smooth: boolean = true) => {
    const savedPosition = state.scrollPositionHistory[section]
    
    if (savedPosition === undefined || savedPosition === null) {
      return
    }
    
    isRestoringRef.current = true
    
    if (smooth) {
      // Use GSAP for smooth scroll restoration
      gsap.to(window, {
        scrollTo: { y: savedPosition, autoKill: false },
        duration: 0.8,
        ease: 'power2.inOut',
        onComplete: () => {
          isRestoringRef.current = false
          dispatch({ type: 'RESTORE_SCROLL_POSITION', payload: section })
        }
      })
    } else {
      // Instant scroll restoration
      window.scrollTo(0, savedPosition)
      isRestoringRef.current = false
      dispatch({ type: 'RESTORE_SCROLL_POSITION', payload: section })
    }
  }, [state.scrollPositionHistory])
  
  // Load scroll position from sessionStorage on mount
  useEffect(() => {
    try {
      const savedData = sessionStorage.getItem('scroll-experience-position')
      if (savedData) {
        const positionData = JSON.parse(savedData)
        const timeDiff = Date.now() - positionData.timestamp
        
        // Only restore if saved within last 5 minutes
        if (timeDiff < 5 * 60 * 1000) {
          dispatch({ 
            type: 'SAVE_SCROLL_POSITION', 
            payload: { 
              section: positionData.section, 
              scrollY: positionData.scrollY 
            } 
          })
          
          // Restore position after a short delay to ensure DOM is ready
          setTimeout(() => {
            restoreScrollPosition(positionData.section, false)
          }, 100)
        }
      }
    } catch (e) {
      console.warn('Failed to load scroll position from sessionStorage:', e)
    }
  }, [restoreScrollPosition])
  
  // Auto-save scroll position when section changes
  useEffect(() => {
    if (!isRestoringRef.current) {
      const currentScrollY = window.scrollY
      saveScrollPosition(state.currentSection, currentScrollY)
    }
  }, [state.currentSection, saveScrollPosition])
  
  // Browser history integration
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.scrollSection) {
        const section = event.state.scrollSection as 'main' | 'transition' | 'model'
        restoreScrollPosition(section, true)
      }
    }
    
    // Save current state to history
    const currentState = {
      scrollSection: state.currentSection,
      scrollY: window.scrollY
    }
    
    window.history.replaceState(currentState, '', window.location.href)
    
    window.addEventListener('popstate', handlePopState)
    
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [state.currentSection, restoreScrollPosition])
  
  // Update scroll progress with enhanced tracking
  const updateScrollProgress = useCallback((progress: number) => {
    dispatch({ type: 'UPDATE_SCROLL_PROGRESS', payload: progress })
  }, [])
  
  // Update current section with transition validation
  const updateSection = useCallback((section: 'main' | 'transition' | 'model') => {
    // Validate section transition using scroll utilities
    const scrollDirection = state.scrollDirection === 'none' ? 'down' : state.scrollDirection
    const transitionResult = calculateSectionTransition(
      state.globalProgress, 
      scrollDirection, 
      state.currentSection
    )
    
    if (transitionResult.isSmooth && transitionResult.sectionIsCorrect) {
      dispatch({ type: 'UPDATE_SECTION', payload: section })
      onSectionChange?.(section)
    }
  }, [onSectionChange, state.globalProgress, state.scrollDirection, state.currentSection])
  
  // Update model state
  const updateModelState = useCallback((updates: Partial<ScrollExperienceState['modelState']>) => {
    dispatch({ type: 'UPDATE_MODEL_STATE', payload: updates })
  }, [])
  
  // Update scroll direction
  const updateScrollDirection = useCallback((direction: 'up' | 'down' | 'none') => {
    dispatch({ type: 'UPDATE_SCROLL_DIRECTION', payload: direction })
  }, [])
  
  // Update scroll velocity
  const updateScrollVelocity = useCallback((velocity: number) => {
    dispatch({ type: 'UPDATE_SCROLL_VELOCITY', payload: velocity })
  }, [])
  
  // Enhanced ScrollTrigger setup with smooth transitions and proper easing
  useEffect(() => {
    // Clean up existing scroll triggers
    scrollTriggerRefs.current.forEach(trigger => trigger.kill())
    scrollTriggerRefs.current = []
    
    // Get document height for proper scroll range calculation
    const getDocumentHeight = () => Math.max(
      document.body.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.clientHeight,
      document.documentElement.scrollHeight,
      document.documentElement.offsetHeight
    )
    
    // Main content section (0% - 30% of scroll)
    const mainTrigger = ScrollTrigger.create({
      trigger: "body",
      start: "top top",
      end: "30% top",
      scrub: 1, // Smooth scrubbing with 1 second lag
      onUpdate: (self) => {
        const rawProgress = self.progress
        const easedProgress = easeInOutCubic(rawProgress)
        const normalizedProgress = easedProgress * 0.3 // Map to 0-0.3 range
        
        // Calculate scroll metrics
        const scrollY = window.scrollY
        const { direction, velocity } = calculateScrollMetrics(scrollY)
        
        updateScrollProgress(normalizedProgress)
        updateScrollDirection(direction)
        updateScrollVelocity(velocity)
        
        if (state.currentSection !== 'main') {
          updateSection('main')
        }
      },
      onEnter: () => {
        updateSection('main')
        updateScrollDirection('down')
      },
      onEnterBack: () => {
        updateSection('main')
        updateScrollDirection('up')
      }
    })
    
    // Transition section (30% - 70% of scroll) with enhanced easing
    const transitionTrigger = ScrollTrigger.create({
      trigger: "body",
      start: "30% top",
      end: "70% top",
      scrub: 1.5, // Slightly more lag for smoother transition
      onUpdate: (self) => {
        const rawProgress = self.progress
        const easedProgress = easeInOutCubic(rawProgress)
        const normalizedProgress = 0.3 + (easedProgress * 0.4) // Map to 0.3-0.7 range
        
        // Calculate scroll metrics
        const scrollY = window.scrollY
        const { direction, velocity } = calculateScrollMetrics(scrollY)
        
        updateScrollProgress(normalizedProgress)
        updateScrollDirection(direction)
        updateScrollVelocity(velocity)
        
        if (state.currentSection !== 'transition') {
          updateSection('transition')
        }
      },
      onEnter: () => {
        updateSection('transition')
        updateScrollDirection('down')
      },
      onEnterBack: () => {
        updateSection('transition')
        updateScrollDirection('up')
      }
    })
    
    // Model section (70% - 100% of scroll) with fine-tuned control
    const modelTrigger = ScrollTrigger.create({
      trigger: "body",
      start: "70% top",
      end: "bottom top",
      scrub: 2, // More lag for precise model control
      onUpdate: (self) => {
        const rawProgress = self.progress
        const easedProgress = easeInOutCubic(rawProgress)
        const normalizedProgress = 0.7 + (easedProgress * 0.3) // Map to 0.7-1.0 range
        
        // Calculate scroll metrics
        const scrollY = window.scrollY
        const { direction, velocity } = calculateScrollMetrics(scrollY)
        
        updateScrollProgress(normalizedProgress)
        updateScrollDirection(direction)
        updateScrollVelocity(velocity)
        
        if (state.currentSection !== 'model') {
          updateSection('model')
        }
      },
      onEnter: () => {
        updateSection('model')
        updateScrollDirection('down')
      },
      onEnterBack: () => {
        updateSection('model')
        updateScrollDirection('up')
      }
    })
    
    // Global scroll listener for additional scroll tracking
    const globalScrollTrigger = ScrollTrigger.create({
      trigger: "body",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const documentHeight = getDocumentHeight()
        const viewportHeight = window.innerHeight
        const scrollTop = window.scrollY
        
        // Normalize scroll progress across entire document
        const globalProgress = normalizeScrollProgress(scrollTop, documentHeight, viewportHeight)
        
        // Calculate scroll metrics for velocity and direction tracking
        const { direction, velocity } = calculateScrollMetrics(scrollTop)
        
        // Update global state
        updateScrollDirection(direction)
        updateScrollVelocity(velocity)
        
        // Adaptive scrub based on velocity (faster scroll = less lag)
        const adaptiveScrub = Math.max(0.5, Math.min(3, 2 - velocity * 0.1))
        
        // Update scrub values for all triggers based on velocity
        scrollTriggerRefs.current.forEach(trigger => {
          if (trigger.vars.scrub !== undefined) {
            trigger.vars.scrub = adaptiveScrub
          }
        })
      }
    })
    
    scrollTriggerRefs.current = [mainTrigger, transitionTrigger, modelTrigger, globalScrollTrigger]
    
    // Refresh ScrollTrigger to ensure proper setup
    ScrollTrigger.refresh()
    
    return () => {
      scrollTriggerRefs.current.forEach(trigger => trigger.kill())
      ScrollTrigger.refresh()
    }
  }, [
    updateScrollProgress, 
    updateSection, 
    updateScrollDirection, 
    updateScrollVelocity,
    calculateScrollMetrics,
    state.currentSection
  ])
  
  // Context value
  const contextValue: ScrollExperienceContextType = {
    state,
    updateScrollProgress,
    updateSection,
    updateModelState,
    updatePerformance,
    updateScrollDirection,
    updateScrollVelocity,
    saveScrollPosition,
    restoreScrollPosition
  }
  
  return (
    <ScrollExperienceContext.Provider value={contextValue}>
      {children}
    </ScrollExperienceContext.Provider>
  )
}

// Hook to use scroll experience context
export function useScrollExperience() {
  const context = useContext(ScrollExperienceContext)
  if (!context) {
    throw new Error('useScrollExperience must be used within a ScrollExperienceProvider')
  }
  return context
}

// Hook for scroll progress utilities
export function useScrollProgress() {
  const { state, updateScrollProgress, updateScrollDirection, updateScrollVelocity } = useScrollExperience()
  
  return {
    globalProgress: state.globalProgress,
    sectionProgress: state.sectionProgress,
    currentSection: state.currentSection,
    scrollDirection: state.scrollDirection,
    scrollVelocity: state.scrollVelocity,
    updateProgress: updateScrollProgress,
    updateDirection: updateScrollDirection,
    updateVelocity: updateScrollVelocity,
    calculateProgress: calculateScrollProgress,
    normalizeProgress: normalizeScrollProgress
  }
}

// Hook for performance monitoring
export function usePerformanceMetrics() {
  const { state } = useScrollExperience()
  
  return {
    fps: state.performance.fps,
    frameTime: state.performance.frameTime,
    memoryUsage: state.performance.memoryUsage,
    drawCalls: state.performance.drawCalls,
    triangles: state.performance.triangles
  }
}

// Hook for scroll direction and velocity tracking
export function useScrollTracking() {
  const { state } = useScrollExperience()
  
  return {
    direction: state.scrollDirection,
    velocity: state.scrollVelocity,
    isScrollingFast: state.scrollVelocity > 2, // Threshold for fast scrolling
    isScrollingUp: state.scrollDirection === 'up',
    isScrollingDown: state.scrollDirection === 'down',
    isStationary: state.scrollDirection === 'none'
  }
}

// Hook for scroll position preservation
export function useScrollPositionPreservation() {
  const { state, saveScrollPosition, restoreScrollPosition } = useScrollExperience()
  
  return {
    scrollPositionHistory: state.scrollPositionHistory,
    savePosition: saveScrollPosition,
    restorePosition: restoreScrollPosition,
    getLastPosition: (section: 'main' | 'transition' | 'model') => state.scrollPositionHistory[section],
    hasStoredPosition: (section: 'main' | 'transition' | 'model') => {
      const position = state.scrollPositionHistory[section]
      return position !== undefined && position !== null && position > 0
    }
  }
}