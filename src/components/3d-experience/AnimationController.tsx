import { AnimationAction, AnimationMixer, LoopRepeat, LoopOnce } from 'three'

export interface AnimationSequence {
  name: string
  duration: number
  startTime: number
  endTime: number
}

export interface AnimationControllerConfig {
  mixer: AnimationMixer
  actions: Record<string, AnimationAction>
  scrollProgress: number
  loopBehavior: 'loop' | 'clamp' | 'reverse'
}

/**
 * AnimationController manages GLB animation playback based on scroll position
 * Handles sequence detection, boundary conditions, and smooth transitions
 */
export class AnimationController {
  private mixer: AnimationMixer
  private actions: Record<string, AnimationAction>
  private sequences: AnimationSequence[]
  private loopBehavior: 'loop' | 'clamp' | 'reverse'
  private currentAction: AnimationAction | null = null

  constructor(config: AnimationControllerConfig) {
    this.mixer = config.mixer
    this.actions = config.actions
    this.loopBehavior = config.loopBehavior
    this.sequences = this.detectSequences()
    this.initializeActions()
  }

  /**
   * Detect animation sequences from available actions
   */
  private detectSequences(): AnimationSequence[] {
    const sequences: AnimationSequence[] = []
    let cumulativeTime = 0

    Object.entries(this.actions).forEach(([name, action]) => {
      const duration = action.getClip().duration
      sequences.push({
        name,
        duration,
        startTime: cumulativeTime,
        endTime: cumulativeTime + duration
      })
      cumulativeTime += duration
    })

    return sequences
  }

  /**
   * Initialize all actions with proper settings
   */
  private initializeActions(): void {
    Object.values(this.actions).forEach(action => {
      action.play()
      action.paused = true
      action.clampWhenFinished = this.loopBehavior === 'clamp'
      action.loop = this.loopBehavior === 'loop' ? LoopRepeat : LoopOnce
    })
  }

  /**
   * Update animation based on scroll progress (0-1)
   */
  public updateFromScroll(scrollProgress: number): void {
    if (this.sequences.length === 0) return

    // Handle boundary conditions based on loop behavior
    let normalizedProgress = scrollProgress

    if (this.loopBehavior === 'loop') {
      // Loop back to beginning when exceeding 1
      normalizedProgress = scrollProgress % 1
    } else if (this.loopBehavior === 'clamp') {
      // Clamp to [0, 1] range
      normalizedProgress = Math.max(0, Math.min(scrollProgress, 1))
    } else if (this.loopBehavior === 'reverse') {
      // Reverse direction when exceeding boundaries
      const cycles = Math.floor(scrollProgress)
      const remainder = scrollProgress - cycles
      normalizedProgress = cycles % 2 === 0 ? remainder : 1 - remainder
    }

    // Find the appropriate sequence and set animation time
    const totalDuration = this.sequences.reduce((sum, seq) => sum + seq.duration, 0)
    const targetTime = normalizedProgress * totalDuration

    // Find which sequence we're in
    let currentSequence = this.sequences[0]
    for (const sequence of this.sequences) {
      if (targetTime >= sequence.startTime && targetTime <= sequence.endTime) {
        currentSequence = sequence
        break
      }
    }

    // Get the action for current sequence
    const action = this.actions[currentSequence.name]
    if (!action) return

    // Switch to new action if needed
    if (this.currentAction !== action) {
      if (this.currentAction) {
        this.currentAction.fadeOut(0.2)
      }
      action.reset().fadeIn(0.2)
      this.currentAction = action
    }

    // Set animation time within the sequence
    const sequenceProgress = targetTime - currentSequence.startTime
    action.time = Math.max(0, Math.min(sequenceProgress, currentSequence.duration))

    // Force mixer update without advancing time
    this.mixer.update(0)
  }

  /**
   * Get current animation sequence index
   */
  public getCurrentSequenceIndex(scrollProgress: number): number {
    const normalizedProgress = this.loopBehavior === 'loop' 
      ? scrollProgress % 1 
      : Math.max(0, Math.min(scrollProgress, 1))
    
    const totalDuration = this.sequences.reduce((sum, seq) => sum + seq.duration, 0)
    const targetTime = normalizedProgress * totalDuration

    for (let i = 0; i < this.sequences.length; i++) {
      const sequence = this.sequences[i]
      if (targetTime >= sequence.startTime && targetTime <= sequence.endTime) {
        return i
      }
    }

    return 0
  }

  /**
   * Get total number of sequences
   */
  public getSequenceCount(): number {
    return this.sequences.length
  }

  /**
   * Get sequence information
   */
  public getSequences(): AnimationSequence[] {
    return [...this.sequences]
  }

  /**
   * Dispose of resources
   */
  public dispose(): void {
    Object.values(this.actions).forEach(action => {
      action.stop()
    })
    this.currentAction = null
  }
}
