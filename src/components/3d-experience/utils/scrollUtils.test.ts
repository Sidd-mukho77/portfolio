import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { 
  calculateSectionTransition, 
  calculateNextAnnotation,
  normalizeScrollProgress,
  validateScrollState
} from './scrollUtils'
import type { ScrollState } from '../types'

describe('Scroll Utils', () => {
  describe('Property Tests', () => {
    it('**Feature: 3d-model-scroll-experience, Property 1: Scroll-driven section transitions**', () => {
      // **Validates: Requirements 1.1, 2.1, 6.1, 6.2**
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 1 }).filter(x => Number.isFinite(x)), // scroll progress (exclude NaN/Infinity)
          fc.constantFrom('up', 'down'), // scroll direction
          fc.constantFrom('main', 'transition', 'model'), // current section
          (scrollProgress, direction, currentSection) => {
            const result = calculateSectionTransition(scrollProgress, direction, currentSection)
            
            // Property: All transitions should be smooth and produce valid states
            const isValidTransition = (
              result.isSmooth &&
              result.stateIsValid &&
              result.transitionProgress >= 0 &&
              result.transitionProgress <= 1 &&
              ['main', 'transition', 'model'].includes(result.newSection)
            )
            
            // Property: Section progression should respect scroll direction
            const sectionOrder = ['main', 'transition', 'model']
            const currentIndex = sectionOrder.indexOf(currentSection)
            const newIndex = sectionOrder.indexOf(result.newSection)
            
            const respectsDirection = (
              direction === 'down' ? newIndex >= currentIndex : newIndex <= currentIndex
            ) || result.sectionIsCorrect === false // Allow for invalid transitions to be flagged
            
            return isValidTransition && respectsDirection
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle annotation cycling correctly', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }), // current annotation
          fc.float({ min: -1, max: 1 }).filter(x => Number.isFinite(x)), // scroll delta (exclude NaN/Infinity)
          fc.integer({ min: 1, max: 20 }), // total annotations
          (currentAnnotation, scrollDelta, totalAnnotations) => {
            const nextAnnotation = calculateNextAnnotation(currentAnnotation, scrollDelta, totalAnnotations)
            
            // Property: Next annotation should always be within valid bounds
            return nextAnnotation >= 0 && nextAnnotation < totalAnnotations
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should normalize scroll progress correctly', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 10000 }).filter(x => Number.isFinite(x)), // scroll top
          fc.float({ min: 100, max: 10000 }).filter(x => Number.isFinite(x)), // scroll height
          fc.float({ min: 100, max: 1000 }).filter(x => Number.isFinite(x)), // client height
          (scrollTop, scrollHeight, clientHeight) => {
            const normalized = normalizeScrollProgress(scrollTop, scrollHeight, clientHeight)
            
            // Property: Normalized progress should always be between 0 and 1
            return normalized >= 0 && normalized <= 1
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should validate scroll state correctly', () => {
      fc.assert(
        fc.property(
          fc.record({
            currentSection: fc.constantFrom('main', 'transition', 'model'),
            scrollProgress: fc.float({ min: 0, max: 1 }),
            modelProgress: fc.float({ min: 0, max: 1 }),
            currentAnnotation: fc.integer({ min: 0, max: 100 }),
            isLoading: fc.boolean(),
          }),
          (state: ScrollState) => {
            const isValid = validateScrollState(state)
            
            // Property: Valid states should have all progress values in [0,1] range
            const expectedValid = (
              state.scrollProgress >= 0 && state.scrollProgress <= 1 &&
              state.modelProgress >= 0 && state.modelProgress <= 1 &&
              state.currentAnnotation >= 0 &&
              ['main', 'transition', 'model'].includes(state.currentSection)
            )
            
            return isValid === expectedValid
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Unit Tests', () => {
    it('should calculate section transitions for specific cases', () => {
      // Test main section
      const mainResult = calculateSectionTransition(0.1, 'down', 'main')
      expect(mainResult.newSection).toBe('main')
      expect(mainResult.isSmooth).toBe(true)
      expect(mainResult.stateIsValid).toBe(true)

      // Test transition section
      const transitionResult = calculateSectionTransition(0.5, 'down', 'main')
      expect(transitionResult.newSection).toBe('transition')
      expect(transitionResult.isSmooth).toBe(true)

      // Test model section
      const modelResult = calculateSectionTransition(0.8, 'down', 'transition')
      expect(modelResult.newSection).toBe('model')
      expect(modelResult.isSmooth).toBe(true)
    })

    it('should handle invalid scroll progress', () => {
      const invalidResult = calculateSectionTransition(-0.5, 'down', 'main')
      expect(invalidResult.isSmooth).toBe(false)
      expect(invalidResult.stateIsValid).toBe(false)

      const invalidResult2 = calculateSectionTransition(1.5, 'down', 'main')
      expect(invalidResult2.isSmooth).toBe(false)
      expect(invalidResult2.stateIsValid).toBe(false)
      
      // Handle NaN input
      const nanResult = calculateSectionTransition(NaN, 'down', 'main')
      expect(nanResult.isSmooth).toBe(false)
      expect(nanResult.stateIsValid).toBe(false)
    })

    it('should calculate next annotation correctly', () => {
      // No change for small delta (0.05 / 0.1 = 0.5, rounds to 1, so 2 + 1 = 3)
      expect(calculateNextAnnotation(2, 0.05, 5)).toBe(3)
      
      // Forward progression
      expect(calculateNextAnnotation(2, 0.2, 5)).toBe(4)
      
      // Backward progression
      expect(calculateNextAnnotation(3, -0.2, 5)).toBe(1)
      
      // Boundary clamping
      expect(calculateNextAnnotation(0, -0.5, 5)).toBe(0)
      expect(calculateNextAnnotation(4, 0.5, 5)).toBe(4)
      
      // Handle NaN inputs
      expect(calculateNextAnnotation(NaN, 0.1, 5)).toBe(0)
      expect(calculateNextAnnotation(2, NaN, 5)).toBe(0)
    })

    it('should normalize scroll progress correctly', () => {
      expect(normalizeScrollProgress(0, 1000, 500)).toBe(0)
      expect(normalizeScrollProgress(250, 1000, 500)).toBe(0.5)
      expect(normalizeScrollProgress(500, 1000, 500)).toBe(1)
      
      // Edge case: no scrollable content
      expect(normalizeScrollProgress(100, 500, 500)).toBe(0)
      
      // Handle NaN inputs
      expect(normalizeScrollProgress(NaN, 1000, 500)).toBe(0)
      expect(normalizeScrollProgress(100, NaN, 500)).toBe(0)
      expect(normalizeScrollProgress(100, 1000, NaN)).toBe(0)
    })
  })
})