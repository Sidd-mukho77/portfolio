import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as fc from 'fast-check'
import { AnimationController } from './AnimationController'
import { AnimationAction, AnimationMixer, AnimationClip, LoopRepeat, LoopOnce } from 'three'

/**
 * **Feature: 3d-model-scroll-experience, Property 4: Animation cycling behavior**
 * **Validates: Requirements 3.1, 3.2, 3.5, 4.5**
 * 
 * For any scroll input within the model section, annotation transitions should follow 
 * the predetermined sequence, provide smooth camera animations, and handle boundary 
 * conditions (first/last annotation) appropriately
 */

describe('AnimationController - Property-Based Tests', () => {
  // Helper to create a mock animation action
  const createMockAction = (duration: number, name: string) => {
    const clip = {
      duration,
      name,
      tracks: [],
      uuid: `clip-${name}`,
      optimize: vi.fn(),
      resetDuration: vi.fn(),
      trim: vi.fn(),
      validate: vi.fn(),
      clone: vi.fn()
    } as unknown as AnimationClip

    const action = {
      play: vi.fn().mockReturnThis(),
      stop: vi.fn().mockReturnThis(),
      reset: vi.fn().mockReturnThis(),
      fadeIn: vi.fn().mockReturnThis(),
      fadeOut: vi.fn().mockReturnThis(),
      getClip: vi.fn().mockReturnValue(clip),
      paused: false,
      time: 0,
      loop: LoopRepeat,
      clampWhenFinished: false,
      enabled: true,
      weight: 1,
      timeScale: 1,
      repetitions: Infinity,
      zeroSlopeAtStart: true,
      zeroSlopeAtEnd: true
    } as unknown as AnimationAction

    return action
  }

  // Helper to create a mock mixer
  const createMockMixer = () => {
    return {
      update: vi.fn(),
      stopAllAction: vi.fn(),
      uncacheRoot: vi.fn(),
      uncacheClip: vi.fn(),
      uncacheAction: vi.fn()
    } as unknown as AnimationMixer
  }

  describe('Property 4: Animation cycling behavior', () => {
    /**
     * Property: Scroll progress maps to valid animation time
     * For any scroll progress value, the resulting animation time should be within valid bounds
     */
    it('should map scroll progress to valid animation time bounds', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 10, noNaN: true }), // scroll progress (can exceed 1 for looping)
          (scrollProgress) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(5, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'loop'
            })

            controller.updateFromScroll(scrollProgress)

            // Animation time should be within [0, duration]
            const duration = action1.getClip().duration
            expect(action1.time).toBeGreaterThanOrEqual(0)
            expect(action1.time).toBeLessThanOrEqual(duration)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Loop behavior cycles back to beginning
     * When scroll progress exceeds 1, looping should bring us back to the start
     */
    it('should cycle back to beginning when scroll exceeds 1 with loop behavior', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 1, noNaN: true }), // base progress
          fc.integer({ min: 0, max: 5 }), // number of complete cycles
          (baseProgress, cycles) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'loop'
            })

            // Test that progress and progress + cycles produce equivalent positions
            controller.updateFromScroll(baseProgress)
            const time1 = action1.time

            controller.updateFromScroll(baseProgress + cycles)
            const time2 = action1.time

            // Times should be approximately equal (within floating point tolerance)
            expect(Math.abs(time1 - time2)).toBeLessThan(0.01)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Clamp behavior respects boundaries
     * When using clamp behavior, scroll progress should never exceed animation bounds
     */
    it('should clamp animation time to boundaries with clamp behavior', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(-2), max: Math.fround(3), noNaN: true }), // scroll progress (including negative and > 1)
          (scrollProgress) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(8, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            controller.updateFromScroll(scrollProgress)

            const duration = action1.getClip().duration
            
            // Time should be clamped to [0, duration]
            expect(action1.time).toBeGreaterThanOrEqual(0)
            expect(action1.time).toBeLessThanOrEqual(duration)

            // If scrollProgress > 1, time should be at max
            if (scrollProgress >= 1) {
              expect(action1.time).toBeCloseTo(duration, 1)
            }
            // If scrollProgress < 0, time should be at min
            if (scrollProgress <= 0) {
              expect(action1.time).toBeCloseTo(0, 1)
            }

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Sequence index is always valid
     * For any scroll progress, the current sequence index should be within valid range
     */
    it('should always return valid sequence index', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 5 }),
          fc.constantFrom('loop', 'clamp', 'reverse'),
          (scrollProgress, loopBehavior) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(3, 'anim1')
            const action2 = createMockAction(4, 'anim2')
            const action3 = createMockAction(5, 'anim3')
            const actions = { anim1: action1, anim2: action2, anim3: action3 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: loopBehavior as 'loop' | 'clamp' | 'reverse'
            })

            const sequenceIndex = controller.getCurrentSequenceIndex(scrollProgress)
            const sequenceCount = controller.getSequenceCount()

            // Index should be within valid range
            expect(sequenceIndex).toBeGreaterThanOrEqual(0)
            expect(sequenceIndex).toBeLessThan(sequenceCount)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Monotonic scroll produces monotonic animation progression (within cycle)
     * Increasing scroll progress should increase animation time (until loop boundary)
     */
    it('should produce monotonic animation progression for monotonic scroll within cycle', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: Math.fround(0.99), noNaN: true }), // first progress
          fc.float({ min: Math.fround(0.01), max: Math.fround(0.1), noNaN: true }), // delta (small positive increment)
          (progress1, delta) => {
            const progress2 = progress1 + delta
            // Ensure we stay within one cycle
            if (progress2 >= 1) return true

            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'loop'
            })

            controller.updateFromScroll(progress1)
            const time1 = action1.time

            controller.updateFromScroll(progress2)
            const time2 = action1.time

            // Time should increase (or stay same if at boundary)
            expect(time2).toBeGreaterThanOrEqual(time1)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Reverse behavior creates ping-pong effect
     * With reverse behavior, even cycles go forward, odd cycles go backward
     */
    it('should create ping-pong effect with reverse behavior', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 0.5, noNaN: true }),
          (baseProgress) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'reverse'
            })

            // First cycle (0-1): forward
            controller.updateFromScroll(baseProgress)
            const timeForward = action1.time

            // Second cycle (1-2): reverse
            controller.updateFromScroll(1 + baseProgress)
            const timeReverse = action1.time

            const duration = action1.getClip().duration
            
            // In reverse cycle, time should be mirrored
            // time at (1 + p) should be approximately duration * (1 - p)
            const expectedReverse = duration * (1 - baseProgress)
            expect(Math.abs(timeReverse - expectedReverse)).toBeLessThan(0.5)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  /**
   * **Feature: 3d-model-scroll-experience, Property 7: Scroll responsiveness and natural feel**
   * **Validates: Requirements 4.2, 4.3, 4.4**
   * 
   * For any scroll velocity or direction change, animations should adapt proportionally, 
   * complete to stable states when stopped, and prevent jarring transitions during rapid input
   */
  describe('Property 7: Scroll responsiveness and natural feel', () => {
    /**
     * Property: Animation adapts proportionally to scroll changes
     * Small scroll changes should produce small animation changes
     */
    it('should adapt animation proportionally to scroll delta', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: Math.fround(0.9), noNaN: true }), // base scroll position
          fc.float({ min: Math.fround(0.001), max: Math.fround(0.1), noNaN: true }), // small scroll delta
          (baseScroll, scrollDelta) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            // Get animation time at base position
            controller.updateFromScroll(baseScroll)
            const time1 = action1.time

            // Get animation time after small scroll change
            controller.updateFromScroll(baseScroll + scrollDelta)
            const time2 = action1.time

            const timeDelta = Math.abs(time2 - time1)
            const duration = action1.getClip().duration

            // Time change should be proportional to scroll change
            // timeDelta / duration should be approximately equal to scrollDelta
            const expectedTimeDelta = scrollDelta * duration
            const proportionalityError = Math.abs(timeDelta - expectedTimeDelta)
            
            // Allow small tolerance for floating point arithmetic
            expect(proportionalityError).toBeLessThan(0.1)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Rapid scroll changes don't cause jarring jumps
     * Large scroll deltas should still produce smooth, bounded animation changes
     */
    it('should prevent jarring jumps during rapid scroll changes', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 1, noNaN: true }), // start position
          fc.float({ min: 0, max: 1, noNaN: true }), // end position (can be far away)
          (startScroll, endScroll) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            // Set initial position
            controller.updateFromScroll(startScroll)
            const time1 = action1.time

            // Jump to new position
            controller.updateFromScroll(endScroll)
            const time2 = action1.time

            const duration = action1.getClip().duration

            // Both times should be valid (within bounds)
            expect(time1).toBeGreaterThanOrEqual(0)
            expect(time1).toBeLessThanOrEqual(duration)
            expect(time2).toBeGreaterThanOrEqual(0)
            expect(time2).toBeLessThanOrEqual(duration)

            // The animation should have a valid time at both positions
            // (no NaN, no Infinity, no negative values)
            expect(Number.isFinite(time1)).toBe(true)
            expect(Number.isFinite(time2)).toBe(true)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Animation reaches stable state at discrete scroll positions
     * At any given scroll position, repeated updates should produce the same animation time
     */
    it('should reach stable state at any scroll position', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 1, noNaN: true }),
          (scrollPosition) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            // Update to position multiple times
            controller.updateFromScroll(scrollPosition)
            const time1 = action1.time

            controller.updateFromScroll(scrollPosition)
            const time2 = action1.time

            controller.updateFromScroll(scrollPosition)
            const time3 = action1.time

            // All times should be identical (stable state)
            expect(time1).toBeCloseTo(time2, 5)
            expect(time2).toBeCloseTo(time3, 5)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Direction changes are handled smoothly
     * Scrolling forward then backward should produce consistent results
     */
    it('should handle scroll direction changes smoothly', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0.2), max: Math.fround(0.8), noNaN: true }), // middle position
          fc.float({ min: Math.fround(0.01), max: Math.fround(0.15), noNaN: true }), // delta
          (middlePosition, delta) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            // Go to middle position
            controller.updateFromScroll(middlePosition)
            const timeMiddle = action1.time

            // Scroll forward
            controller.updateFromScroll(middlePosition + delta)
            const timeForward = action1.time

            // Scroll back to middle
            controller.updateFromScroll(middlePosition)
            const timeBackToMiddle = action1.time

            // Returning to the same scroll position should give the same animation time
            expect(Math.abs(timeMiddle - timeBackToMiddle)).toBeLessThan(0.01)

            // Forward scroll should increase time
            expect(timeForward).toBeGreaterThan(timeMiddle)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Continuous scroll produces continuous animation
     * A sequence of small scroll steps should produce monotonically increasing animation time
     */
    it('should produce continuous animation for continuous scroll', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: Math.fround(0.7), noNaN: true }), // start position
          fc.array(fc.float({ min: Math.fround(0.001), max: Math.fround(0.05), noNaN: true }), { minLength: 3, maxLength: 10 }), // sequence of small deltas
          (startPosition, deltas) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            let currentPosition = startPosition
            let previousTime = -1

            controller.updateFromScroll(currentPosition)
            previousTime = action1.time

            // Apply each delta and verify monotonic increase
            for (const delta of deltas) {
              currentPosition += delta
              if (currentPosition > 1) break // Stop if we exceed bounds

              controller.updateFromScroll(currentPosition)
              const currentTime = action1.time

              // Time should increase or stay the same (monotonic)
              expect(currentTime).toBeGreaterThanOrEqual(previousTime)

              previousTime = currentTime
            }

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Animation velocity correlates with scroll velocity
     * Larger scroll deltas should produce larger animation time deltas
     */
    it('should correlate animation velocity with scroll velocity', () => {
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0.1), max: Math.fround(0.5), noNaN: true }), // base position
          fc.float({ min: Math.fround(0.01), max: Math.fround(0.1), noNaN: true }), // small delta
          fc.float({ min: Math.fround(0.15), max: Math.fround(0.3), noNaN: true }), // large delta
          (basePosition, smallDelta, largeDelta) => {
            const mixer = createMockMixer()
            const action1 = createMockAction(10, 'animation1')
            const actions = { animation1: action1 }

            const controller = new AnimationController({
              mixer,
              actions,
              scrollProgress: 0,
              loopBehavior: 'clamp'
            })

            // Measure animation change for small scroll delta
            controller.updateFromScroll(basePosition)
            const time1 = action1.time

            controller.updateFromScroll(basePosition + smallDelta)
            const time2 = action1.time
            const smallAnimDelta = time2 - time1

            // Reset and measure animation change for large scroll delta
            controller.updateFromScroll(basePosition)
            controller.updateFromScroll(basePosition + largeDelta)
            const time3 = action1.time
            const largeAnimDelta = time3 - time1

            // Larger scroll delta should produce larger animation delta
            expect(largeAnimDelta).toBeGreaterThan(smallAnimDelta)

            // The ratio should be approximately proportional
            const scrollRatio = largeDelta / smallDelta
            const animRatio = largeAnimDelta / smallAnimDelta
            
            // Allow some tolerance for floating point arithmetic
            expect(Math.abs(scrollRatio - animRatio)).toBeLessThan(1)

            controller.dispose()
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})
