import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { render } from '@testing-library/react'
import { UIOverlay } from './UIOverlay'
import type { Annotation } from './types'
import * as THREE from 'three'

/**
 * **Feature: 3d-model-scroll-experience, Property 8: Design system consistency**
 * **Validates: Requirements 7.1, 7.2, 7.3, 7.5**
 * 
 * For any UI element in the model viewer experience, styling, typography, and visual 
 * elements should maintain consistency with the existing portfolio design system
 */

// Helper function to extract CSS classes from rendered component
const extractClasses = (html: string): Set<string> => {
  const classMatches = html.match(/class="([^"]*)"/g) || []
  const classes = new Set<string>()
  
  classMatches.forEach(match => {
    const classString = match.replace(/class="([^"]*)"/, '$1')
    classString.split(' ').forEach(cls => {
      if (cls.trim()) classes.add(cls.trim())
    })
  })
  
  return classes
}

// Helper function to check if classes contain design system tokens
const hasDesignSystemClasses = (classes: Set<string>): boolean => {
  const designSystemPatterns = [
    /^bg-(background|foreground|primary|secondary|muted|accent|destructive)/,
    /^text-(foreground|primary|secondary|muted|accent|destructive)/,
    /^border-(primary|secondary|muted|accent|destructive)/,
    /^rounded-(lg|md|sm|full)/,
    /^glass-effect$/,
    /^backdrop-blur/,
    /^transition/,
    /^animate/,
  ]
  
  for (const cls of classes) {
    for (const pattern of designSystemPatterns) {
      if (pattern.test(cls)) {
        return true
      }
    }
  }
  
  return false
}

// Helper to create mock annotation
const createMockAnnotation = (id: string, title?: string, description?: string): Annotation => ({
  id,
  position: new THREE.Vector3(0, 0, 0),
  target: new THREE.Vector3(0, 0, 0),
  cameraPosition: new THREE.Vector3(0, 0, 0),
  title,
  description,
})

describe('UIOverlay - Property-Based Tests', () => {
  describe('Property 8: Design system consistency', () => {
    /**
     * Property: Loading states use consistent design system classes
     * For any loading progress value, the loading indicator should use design system tokens
     */
    it('should use design system classes for loading states', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 1, noNaN: true }), // loading progress
          (progress) => {
            const { container } = render(
              <UIOverlay
                isLoading={true}
                loadingProgress={progress}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Should contain design system classes
            expect(hasDesignSystemClasses(classes)).toBe(true)
            
            // Should use glass-effect for consistency
            expect(classes.has('glass-effect')).toBe(true)
            
            // Should use design system colors
            const hasDesignColors = Array.from(classes).some(cls =>
              cls.includes('bg-background') ||
              cls.includes('bg-primary') ||
              cls.includes('bg-muted') ||
              cls.includes('text-foreground') ||
              cls.includes('text-muted-foreground')
            )
            expect(hasDesignColors).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Error states maintain design system consistency
     * For any error message, the error fallback should use consistent styling
     */
    it('should use design system classes for error states', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 200 }), // error message
          (errorMessage) => {
            const error = new Error(errorMessage)
            const { container } = render(
              <UIOverlay
                isLoading={false}
                error={error}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Should contain design system classes
            expect(hasDesignSystemClasses(classes)).toBe(true)
            
            // Should use glass-effect for consistency
            expect(classes.has('glass-effect')).toBe(true)
            
            // Should use destructive color for errors
            const hasDestructiveColor = Array.from(classes).some(cls =>
              cls.includes('destructive') || cls.includes('bg-destructive')
            )
            expect(hasDestructiveColor).toBe(true)
            
            // Should use consistent border radius
            const hasRoundedCorners = Array.from(classes).some(cls =>
              cls.includes('rounded')
            )
            expect(hasRoundedCorners).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Annotation display uses consistent typography
     * For any annotation content, typography should match design system
     */
    it('should use consistent typography for annotation display', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }), // annotation id
          fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }), // title
          fc.option(fc.string({ minLength: 1, maxLength: 300 }), { nil: undefined }), // description
          (id, title, description) => {
            const annotation = createMockAnnotation(id, title, description)
            
            const { container } = render(
              <UIOverlay
                isLoading={false}
                currentAnnotation={annotation}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Should contain design system classes
            expect(hasDesignSystemClasses(classes)).toBe(true)
            
            // Should use consistent text colors
            const hasTextColors = Array.from(classes).some(cls =>
              cls.includes('text-foreground') ||
              cls.includes('text-muted-foreground') ||
              cls.includes('text-primary')
            )
            expect(hasTextColors).toBe(true)
            
            // Should use consistent font sizing
            const hasFontSizing = Array.from(classes).some(cls =>
              cls.includes('text-lg') ||
              cls.includes('text-sm') ||
              cls.includes('text-xs')
            )
            expect(hasFontSizing).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: All UI states use glass-effect for visual consistency
     * For any UI state, the glass-effect class should be present
     */
    it('should consistently apply glass-effect across all UI states', () => {
      fc.assert(
        fc.property(
          fc.boolean(), // isLoading
          fc.option(fc.float({ min: 0, max: 1, noNaN: true }), { nil: undefined }), // progress
          fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }), // error message
          (isLoading, progress, errorMessage) => {
            const error = errorMessage ? new Error(errorMessage) : undefined
            
            const { container } = render(
              <UIOverlay
                isLoading={isLoading}
                loadingProgress={progress}
                error={error}
              />
            )
            
            const html = container.innerHTML
            
            // If any UI is rendered, it should use glass-effect
            if (html.includes('class=')) {
              const classes = extractClasses(html)
              
              // Should have glass-effect for visual consistency
              const hasGlassEffect = classes.has('glass-effect')
              
              // Only check if there's actual content rendered
              if (isLoading || error) {
                expect(hasGlassEffect).toBe(true)
              }
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Transition classes are consistently applied
     * For any UI element, transitions should use design system animation classes
     */
    it('should use consistent transition and animation classes', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }), // annotation id
          fc.string({ minLength: 1, maxLength: 100 }), // title
          (id, title) => {
            const annotation = createMockAnnotation(id, title, 'Test description')
            
            const { container } = render(
              <UIOverlay
                isLoading={false}
                currentAnnotation={annotation}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Should use transition classes for smooth animations
            const hasTransitions = Array.from(classes).some(cls =>
              cls.includes('transition') || cls.includes('animate')
            )
            expect(hasTransitions).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Border styling is consistent across components
     * For any UI component, borders should use design system border classes
     */
    it('should use consistent border styling from design system', () => {
      fc.assert(
        fc.property(
          fc.boolean(), // isLoading
          fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }), // error
          (isLoading, errorMessage) => {
            const error = errorMessage ? new Error(errorMessage) : undefined
            
            const { container } = render(
              <UIOverlay
                isLoading={isLoading}
                error={error}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // If borders are used, they should use design system colors
            const borderClasses = Array.from(classes).filter(cls => cls.includes('border'))
            
            if (borderClasses.length > 0) {
              const hasDesignSystemBorders = borderClasses.some(cls =>
                cls.includes('border-primary') ||
                cls.includes('border-secondary') ||
                cls.includes('border-muted') ||
                cls.includes('border-destructive')
              )
              
              // At least some borders should use design system colors
              expect(hasDesignSystemBorders).toBe(true)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Spacing and padding use consistent scale
     * For any UI element, spacing should follow design system scale
     */
    it('should use consistent spacing scale from design system', () => {
      fc.assert(
        fc.property(
          fc.boolean(), // isLoading
          fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }), // annotation id
          (isLoading, annotationId) => {
            const annotation = annotationId ? createMockAnnotation(annotationId, 'Title') : undefined
            
            const { container } = render(
              <UIOverlay
                isLoading={isLoading}
                currentAnnotation={annotation}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Should use consistent padding/margin scale (p-*, m-*, gap-*)
            const hasSpacing = Array.from(classes).some(cls =>
              /^(p|m|gap|space)-\d+$/.test(cls) || cls.includes('px-') || cls.includes('py-')
            )
            
            // If any content is rendered, it should have spacing
            if (container.innerHTML.includes('class=')) {
              expect(hasSpacing).toBe(true)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Loading progress values are clamped to valid range
     * For any progress value, it should be displayed within 0-100% range
     */
    it('should clamp loading progress to valid display range', () => {
      fc.assert(
        fc.property(
          fc.float({ min: -10, max: 10, noNaN: true }), // progress (including invalid values)
          (progress) => {
            const { container } = render(
              <UIOverlay
                isLoading={true}
                loadingProgress={progress}
              />
            )
            
            const html = container.innerHTML
            
            // Extract percentage if displayed - match both integer and scientific notation
            const percentMatch = html.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)%/)
            
            if (percentMatch) {
              const displayedPercent = parseFloat(percentMatch[1])
              
              // Should be clamped to 0-100 range
              expect(displayedPercent).toBeGreaterThanOrEqual(0)
              expect(displayedPercent).toBeLessThanOrEqual(100)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    /**
     * Property: Color palette consistency across all states
     * For any UI state, only design system colors should be used
     */
    it('should only use design system color palette', () => {
      fc.assert(
        fc.property(
          fc.boolean(), // isLoading
          fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }), // error
          fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }), // annotation id
          (isLoading, errorMessage, annotationId) => {
            const error = errorMessage ? new Error(errorMessage) : undefined
            const annotation = annotationId ? createMockAnnotation(annotationId, 'Title') : undefined
            
            const { container } = render(
              <UIOverlay
                isLoading={isLoading}
                error={error}
                currentAnnotation={annotation}
              />
            )
            
            const classes = extractClasses(container.innerHTML)
            
            // Extract color-related classes
            const colorClasses = Array.from(classes).filter(cls =>
              cls.includes('bg-') || cls.includes('text-') || cls.includes('border-')
            )
            
            // All color classes should be from design system
            const validColorTokens = [
              'background', 'foreground', 'primary', 'secondary', 'muted',
              'accent', 'destructive', 'card', 'popover', 'input', 'ring'
            ]
            
            colorClasses.forEach(cls => {
              const hasValidToken = validColorTokens.some(token => cls.includes(token))
              
              // Should use design system color tokens (or be a utility class)
              expect(
                hasValidToken ||
                cls.includes('transparent') ||
                cls.includes('current') ||
                cls.includes('inherit') ||
                !cls.match(/-(red|blue|green|yellow|purple|pink|gray|slate|zinc)-/)
              ).toBe(true)
            })
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})
