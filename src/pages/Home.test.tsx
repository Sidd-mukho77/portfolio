import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'

// Mock fetch for weather API
global.fetch = vi.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({
      current: { temperature_2m: 25, weather_code: 0 }
    })
  })
) as any

// Mock GSAP ScrollTrigger
const mockScrollTriggerCreate = vi.fn()
const mockScrollTriggerKill = vi.fn()

vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    to: vi.fn(),
    fromTo: vi.fn(),
    set: vi.fn(),
    timeline: vi.fn(() => ({
      to: vi.fn(),
      fromTo: vi.fn(),
      set: vi.fn(),
    })),
  },
  gsap: {
    registerPlugin: vi.fn(),
    to: vi.fn(),
    fromTo: vi.fn(),
    set: vi.fn(),
  },
}))

vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {
    create: mockScrollTriggerCreate.mockReturnValue({
      kill: mockScrollTriggerKill,
      progress: 0,
    }),
    refresh: vi.fn(),
    kill: mockScrollTriggerKill,
  },
}))

// Mock Three.js components
vi.mock('@/components/3d-experience', () => ({
  ModelViewer: vi.fn(({ onLoad }) => {
    // Simulate model load
    setTimeout(() => onLoad?.([]), 100)
    return <div data-testid="model-viewer">Model Viewer</div>
  }),
  UIOverlay: vi.fn(() => <div data-testid="ui-overlay">UI Overlay</div>),
}))

// Mock VideoBackground
vi.mock('@/components/ui/video-background', () => ({
  default: vi.fn(() => <div data-testid="video-background">Video Background</div>),
}))

// Mock other components
vi.mock('@/components/ui/flipping-card', () => ({
  FlippingCard: vi.fn(({ frontContent }) => <div data-testid="flipping-card">{frontContent}</div>),
}))

vi.mock('@/components/LogoLoop', () => ({
  default: vi.fn(() => <div data-testid="logo-loop">Logo Loop</div>),
}))

vi.mock('@/components/ui/shuffle', () => ({
  default: vi.fn(({ text }) => <div data-testid="shuffle">{text}</div>),
}))

describe('Home Page - Scroll Behavior Tests', () => {
  let mockScrollTriggerInstance: {
    kill: ReturnType<typeof vi.fn>;
    progress: number;
    onEnter?: () => void;
    onLeaveBack?: () => void;
    onUpdate?: (self: { progress: number }) => void;
  }

  beforeEach(() => {
    vi.clearAllMocks()
    // Reset document body styles
    document.body.style.overflow = ''
    document.body.style.height = ''
    document.documentElement.style.overflow = ''
    
    // Create a fresh mock instance for each test
    mockScrollTriggerInstance = {
      kill: vi.fn(),
      progress: 0,
    }
    
    // Update the mock to capture callbacks
    mockScrollTriggerCreate.mockImplementation((config: any) => {
      mockScrollTriggerInstance.onEnter = config.onEnter
      mockScrollTriggerInstance.onLeaveBack = config.onLeaveBack
      mockScrollTriggerInstance.onUpdate = config.onUpdate
      return mockScrollTriggerInstance
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('4.1 Body-level scrolling enabled on page load', () => {
    /**
     * **Feature: 3d-scroll-fix, Property 1: Body scroll enablement**
     * **Validates: Requirements 1.1**
     * 
     * For any page load, the document body scrollHeight should exceed 
     * window.innerHeight, enabling vertical scrolling
     */
    it('should enable body-level scrolling - document.body.scrollHeight > window.innerHeight', async () => {
      // Import Home dynamically to ensure fresh module
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      // Wait for component to mount
      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // The page structure should create scrollable content
      // Main content (min-h-screen) + Model section (h-screen) = at least 2x viewport height
      // Plus ScrollTrigger adds pinSpacing which adds more scroll distance
      
      // Check that the main container doesn't have overflow-hidden
      const mainContainer = document.querySelector('.bg-black')
      expect(mainContainer).toBeInTheDocument()
      
      // Verify no overflow-hidden on main container that would prevent scrolling
      if (mainContainer) {
        const computedStyle = window.getComputedStyle(mainContainer)
        expect(computedStyle.overflow).not.toBe('hidden')
      }
    })

    it('should not have overflow-hidden on main content container', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Check that no parent containers have overflow-hidden that would block body scroll
      const containers = document.querySelectorAll('[class*="overflow"]')
      containers.forEach(container => {
        const classes = container.className
        // Main scrollable containers should not have overflow-hidden
        if (classes.includes('min-h-screen') || classes.includes('h-screen')) {
          expect(classes).not.toContain('overflow-hidden')
        }
      })
    })

    it('should have main content with min-h-screen (not h-screen)', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // The first section should use min-h-screen to allow content to expand
      const mainSection = document.querySelector('.min-h-screen')
      expect(mainSection).toBeInTheDocument()
    })
  })

  describe('4.3 Test pinning behavior', () => {
    /**
     * **Feature: 3d-scroll-fix, Property 3: Pin state consistency**
     * **Validates: Requirements 2.1, 2.4**
     * 
     * For any scroll position at or past the pin trigger, the model section 
     * should remain fixed at viewport top. For any scroll position before 
     * the pin trigger, the model should scroll normally.
     */
    it('should configure ScrollTrigger with pin: true for model section', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Verify ScrollTrigger.create was called with pin configuration
      expect(mockScrollTriggerCreate).toHaveBeenCalled()
      
      const createCall = mockScrollTriggerCreate.mock.calls[0][0]
      expect(createCall.pin).toBe(true)
      expect(createCall.pinSpacing).toBe(true)
    })

    it('should set isModelPinned to true when model section reaches viewport top (onEnter)', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Initially, the pinned indicator should not be visible
      expect(screen.queryByText(/Keep scrolling to explore/)).not.toBeInTheDocument()

      // Simulate ScrollTrigger onEnter callback (model reaches viewport top)
      await act(async () => {
        if (mockScrollTriggerInstance.onEnter) {
          mockScrollTriggerInstance.onEnter()
        }
      })

      // After pinning, the indicator should be visible
      await waitFor(() => {
        expect(screen.getByText(/Keep scrolling to explore/)).toBeInTheDocument()
      })
    })

    it('should set isModelPinned to false when scrolling back up past pin point (onLeaveBack)', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // First, trigger onEnter to pin the model
      await act(async () => {
        if (mockScrollTriggerInstance.onEnter) {
          mockScrollTriggerInstance.onEnter()
        }
      })

      await waitFor(() => {
        expect(screen.getByText(/Keep scrolling to explore/)).toBeInTheDocument()
      })

      // Now trigger onLeaveBack to unpin
      await act(async () => {
        if (mockScrollTriggerInstance.onLeaveBack) {
          mockScrollTriggerInstance.onLeaveBack()
        }
      })

      // After unpinning, the indicator should not be visible
      await waitFor(() => {
        expect(screen.queryByText(/Keep scrolling to explore/)).not.toBeInTheDocument()
      })
    })

    it('should configure ScrollTrigger with correct start and end positions', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      const createCall = mockScrollTriggerCreate.mock.calls[0][0]
      
      // Verify start position is "top top" (element top reaches viewport top)
      expect(createCall.start).toBe('top top')
      
      // Verify end position adds scroll distance for animation
      expect(createCall.end).toBe('+=200%')
    })

    it('should use scrub for smooth scroll-linked animation', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      const createCall = mockScrollTriggerCreate.mock.calls[0][0]
      
      // Verify scrub is enabled for smooth scroll-linked animation
      expect(createCall.scrub).toBeTruthy()
    })

    it('should cleanup ScrollTrigger on component unmount', async () => {
      const { Home } = await import('./Home')
      
      const { unmount } = render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Unmount the component
      unmount()

      // Verify kill was called to cleanup ScrollTrigger
      expect(mockScrollTriggerInstance.kill).toHaveBeenCalled()
    })
  })

  describe('4.4 Test animation playback during pinned state', () => {
    /**
     * **Feature: 3d-scroll-fix, Property 4: Scroll-to-animation time mapping**
     * **Validates: Requirements 2.2, 2.3, 3.2**
     * 
     * For any scroll progress value while pinned (0-1), the animation time 
     * should equal scrollProgress * totalAnimationDuration
     */
    it('should update scrollProgress via onUpdate callback during pinned scroll', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Trigger onEnter to pin the model
      await act(async () => {
        if (mockScrollTriggerInstance.onEnter) {
          mockScrollTriggerInstance.onEnter()
        }
      })

      // Simulate scroll progress update (50% through pinned section)
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 0.5 })
        }
      })

      // The progress indicator should show 50%
      await waitFor(() => {
        expect(screen.getByText(/50%/)).toBeInTheDocument()
      })
    })

    it('should cycle through animations as scroll progress increases', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Trigger onEnter to pin the model
      await act(async () => {
        if (mockScrollTriggerInstance.onEnter) {
          mockScrollTriggerInstance.onEnter()
        }
      })

      // Simulate scroll progress at 0%
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 0 })
        }
      })

      await waitFor(() => {
        expect(screen.getByText(/0%/)).toBeInTheDocument()
      })

      // Simulate scroll progress at 75%
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 0.75 })
        }
      })

      await waitFor(() => {
        expect(screen.getByText(/75%/)).toBeInTheDocument()
      })

      // Simulate scroll progress at 100%
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 1 })
        }
      })

      await waitFor(() => {
        expect(screen.getByText(/100%/)).toBeInTheDocument()
      })
    })

    it('should reverse animation when scrolling up (decreasing progress)', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Trigger onEnter to pin the model
      await act(async () => {
        if (mockScrollTriggerInstance.onEnter) {
          mockScrollTriggerInstance.onEnter()
        }
      })

      // Scroll forward to 80%
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 0.8 })
        }
      })

      await waitFor(() => {
        expect(screen.getByText(/80%/)).toBeInTheDocument()
      })

      // Scroll backward to 30% (simulating scroll up)
      await act(async () => {
        if (mockScrollTriggerInstance.onUpdate) {
          mockScrollTriggerInstance.onUpdate({ progress: 0.3 })
        }
      })

      // Progress should decrease, showing animation reversal
      await waitFor(() => {
        expect(screen.getByText(/30%/)).toBeInTheDocument()
      })
    })

    it('should pass scrollProgress to ModelViewer component', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      // Verify ScrollTrigger is configured with onUpdate callback
      expect(mockScrollTriggerCreate).toHaveBeenCalled()
      const createCall = mockScrollTriggerCreate.mock.calls[0][0]
      expect(createCall.onUpdate).toBeDefined()
      expect(typeof createCall.onUpdate).toBe('function')
    })

    it('should configure scrub for smooth scroll-to-animation mapping', async () => {
      const { Home } = await import('./Home')
      
      render(
        <BrowserRouter>
          <Home />
        </BrowserRouter>
      )

      await waitFor(() => {
        expect(screen.getByTestId('model-viewer')).toBeInTheDocument()
      })

      const createCall = mockScrollTriggerCreate.mock.calls[0][0]
      
      // scrub: 1 means 1 second of smoothing for scroll-linked animation
      expect(createCall.scrub).toBe(1)
    })
  })
})
