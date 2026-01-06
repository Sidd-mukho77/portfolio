import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { isAnnotationActive, getNextAnnotationIndex } from './AnnotationManager'

/**
 * **Feature: 3d-model-scroll-experience, Property 6: Annotation display and highlighting**
 * **Validates: Requirements 3.3, 3.4**
 * 
 * For any active annotation, the system should highlight the relevant model area, 
 * display associated content, and provide appropriate visual emphasis
 */

describe('AnnotationManager - Property-Based Tests', () => {
  describe('Property 6: Annotation display and highlighting', () => {
    /**
     * Property: Active annotation index is always valid
     * For any annotation index and total count, the active check should handle bounds correctly
     */
    it('should correctly identify active annotations within valid bounds', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 20 }), // annotation index
          fc.integer({ min: 0, max: 20 }), // current index
          fc.integer({ min: 1, max: 20 }), // total annotations
          (annotationIndex, currentIndex, totalAnnotations) => {
            const isActive = isAnnotationActive(annotationIndex, currentIndex, totalAnnotations)
            
            // If both indices are within bounds and equal, should be active
            if (annotationIndex < totalAnnotations && currentIndex < totalAnnotations) {
              if (annotationIndex === currentIndex) {
                expect(isActive).toBe(true)
              } else {
                expect(isActive).toBe(false)
              }
            } else {
              // Out of bounds should always be inactive
              expect(isActive).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Only one annotation is active at a time
     * For any current index, only that specific annotation should be active
     */
    it('should ensure only one annotation is active at any time', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }), // current index
          fc.integer({ min: 1, max: 10 }), // total annotations
          (currentIndex, totalAnnotations) => {
            // Ensure current index is within bounds
            if (currentIndex >= totalAnnotations) return true
            
            let activeCount = 0
            
            // Check all annotations
            for (let i = 0; i < totalAnnotations; i++) {
              if (isAnnotationActive(i, currentIndex, totalAnnotations)) {
                activeCount++
              }
            }
            
            // Exactly one annotation should be active
            expect(activeCount).toBe(1)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Negative indices are never active
     * For any negative annotation or current index, should return false
     */
    it('should handle negative indices correctly', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -100, max: -1 }), // negative index
          fc.integer({ min: 1, max: 10 }), // total annotations
          (negativeIndex, totalAnnotations) => {
            // Negative annotation index
            expect(isAnnotationActive(negativeIndex, 0, totalAnnotations)).toBe(false)
            
            // Negative current index
            expect(isAnnotationActive(0, negativeIndex, totalAnnotations)).toBe(false)
            
            // Both negative
            expect(isAnnotationActive(negativeIndex, negativeIndex, totalAnnotations)).toBe(false)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Next annotation index with loop behavior cycles correctly
     * For any current index and scroll direction, looping should wrap around
     */
    it('should cycle through annotations with loop behavior', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }), // current index
          fc.float({ min: -10, max: 10, noNaN: true }), // scroll delta
          fc.integer({ min: 1, max: 10 }), // total annotations
          (currentIndex, scrollDelta, totalAnnotations) => {
            // Ensure current index is within bounds
            if (currentIndex >= totalAnnotations) return true
            
            const nextIndex = getNextAnnotationIndex(
              currentIndex,
              scrollDelta,
              totalAnnotations,
              'loop'
            )
            
            // Next index should always be within bounds
            expect(nextIndex).toBeGreaterThanOrEqual(0)
            expect(nextIndex).toBeLessThan(totalAnnotations)
            
            // If scrolling forward from last, should wrap to first
            if (scrollDelta > 0 && currentIndex === totalAnnotations - 1) {
              expect(nextIndex).toBe(0)
            }
            
            // If scrolling backward from first, should wrap to last
            if (scrollDelta < 0 && currentIndex === 0) {
              expect(nextIndex).toBe(totalAnnotations - 1)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Next annotation index with clamp behavior respects boundaries
     * For any current index and scroll direction, clamping should not exceed bounds
     */
    it('should clamp annotation indices to boundaries with clamp behavior', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }), // current index
          fc.float({ min: -10, max: 10, noNaN: true }), // scroll delta
          fc.integer({ min: 1, max: 10 }), // total annotations
          (currentIndex, scrollDelta, totalAnnotations) => {
            // Ensure current index is within bounds
            if (currentIndex >= totalAnnotations) return true
            
            const nextIndex = getNextAnnotationIndex(
              currentIndex,
              scrollDelta,
              totalAnnotations,
              'clamp'
            )
            
            // Next index should always be within bounds
            expect(nextIndex).toBeGreaterThanOrEqual(0)
            expect(nextIndex).toBeLessThan(totalAnnotations)
            
            // If at first and scrolling backward, should stay at first
            if (scrollDelta < 0 && currentIndex === 0) {
              expect(nextIndex).toBe(0)
            }
            
            // If at last and scrolling forward, should stay at last
            if (scrollDelta > 0 && currentIndex === totalAnnotations - 1) {
              expect(nextIndex).toBe(totalAnnotations - 1)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Zero scroll delta maintains current index
     * For any current index, zero scroll should not change the index
     */
    it('should maintain current index when scroll delta is zero', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }), // current index
          fc.integer({ min: 1, max: 10 }), // total annotations
          fc.constantFrom('loop', 'clamp'), // loop behavior
          (currentIndex, totalAnnotations, loopBehavior) => {
            // Ensure current index is within bounds
            if (currentIndex >= totalAnnotations) return true
            
            const nextIndex = getNextAnnotationIndex(
              currentIndex,
              0, // zero scroll delta
              totalAnnotations,
              loopBehavior as 'loop' | 'clamp'
            )
            
            // Index should remain unchanged
            expect(nextIndex).toBe(currentIndex)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Monotonic scroll produces monotonic index changes (within bounds)
     * For consistent scroll direction, indices should change consistently
     */
    it('should produce consistent index changes for consistent scroll direction', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 8 }), // current index (not at boundaries)
          fc.float({ min: Math.fround(0.1), max: 10, noNaN: true }), // positive scroll delta
          fc.integer({ min: 3, max: 10 }), // total annotations (at least 3)
          (currentIndex, scrollDelta, totalAnnotations) => {
            // Ensure current index is within bounds and not at boundaries
            if (currentIndex >= totalAnnotations - 1) return true
            
            const nextIndexLoop = getNextAnnotationIndex(
              currentIndex,
              scrollDelta,
              totalAnnotations,
              'loop'
            )
            
            const nextIndexClamp = getNextAnnotationIndex(
              currentIndex,
              scrollDelta,
              totalAnnotations,
              'clamp'
            )
            
            // For positive scroll in middle of range, both should increment
            expect(nextIndexLoop).toBe(currentIndex + 1)
            expect(nextIndexClamp).toBe(currentIndex + 1)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Empty annotation list is handled gracefully
     * For zero total annotations, functions should handle gracefully
     */
    it('should handle empty annotation lists gracefully', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -5, max: 10 }), // any index
          fc.float({ min: -10, max: 10, noNaN: true }), // any scroll delta
          (index, scrollDelta) => {
            // isAnnotationActive should return false for empty list
            expect(isAnnotationActive(index, index, 0)).toBe(false)
            
            // getNextAnnotationIndex should return 0 for empty list
            expect(getNextAnnotationIndex(index, scrollDelta, 0, 'loop')).toBe(0)
            expect(getNextAnnotationIndex(index, scrollDelta, 0, 'clamp')).toBe(0)
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})
