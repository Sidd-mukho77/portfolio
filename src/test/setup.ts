import { vi } from 'vitest'
import '@testing-library/jest-dom'

// Mock GSAP for testing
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
  ScrollTrigger: {
    create: vi.fn(),
    refresh: vi.fn(),
    kill: vi.fn(),
  },
}))

// Mock Three.js for testing
class MockVector3 {
  x: number
  y: number
  z: number
  
  constructor(x = 0, y = 0, z = 0) {
    this.x = x
    this.y = y
    this.z = z
  }
  set() { return this }
  copy() { return this }
  clone() { return new MockVector3(this.x, this.y, this.z) }
  add(v: any) { 
    this.x += v.x
    this.y += v.y
    this.z += v.z
    return this 
  }
  lerp() { return this }
  fromArray(array: number[]) {
    this.x = array[0] || 0
    this.y = array[1] || 0
    this.z = array[2] || 0
    return this
  }
  toArray() {
    return [this.x, this.y, this.z]
  }
}

vi.mock('three', () => ({
  Vector3: MockVector3,
  Box3: class MockBox3 {},
  Sphere: class MockSphere {},
  Group: class MockGroup {
    constructor() {
      this.isObject3D = true
      this.children = []
      this.userData = {}
      this.parent = null
    }
    add(child) {
      this.children.push(child)
      child.parent = this
    }
    remove(child) {
      const index = this.children.indexOf(child)
      if (index !== -1) {
        this.children.splice(index, 1)
        child.parent = null
      }
    }
    traverse(callback) {
      callback(this)
      this.children.forEach(child => {
        if (child.traverse) {
          child.traverse(callback)
        } else {
          callback(child)
        }
      })
    }
    clone() {
      const cloned = new MockGroup()
      cloned.children = [...this.children]
      cloned.userData = { ...this.userData }
      return cloned
    }
    clear() {
      this.children = []
    }
  },
  AnimationClip: class MockAnimationClip {},
  AnimationAction: class MockAnimationAction {},
  AnimationMixer: class MockAnimationMixer {},
  Material: class MockMaterial {
    constructor() {
      this.isMaterial = true
    }
    dispose() {}
  },
  MeshBasicMaterial: class MockMeshBasicMaterial {
    constructor(params = {}) {
      this.isMaterial = true
      this.color = params.color || 0xffffff
    }
    dispose() {}
  },
  Camera: class MockCamera {},
  Color: class MockColor {
    constructor(color) {
      this.color = color
    }
  },
  Texture: class MockTexture {
    constructor() {
      this.isTexture = true
      this.image = { width: 512, height: 512 }
    }
    dispose() {}
  },
  BoxGeometry: class MockBoxGeometry {
    constructor(width = 1, height = 1, depth = 1) {
      this.isBufferGeometry = true
      this.attributes = {
        position: { array: new Float32Array(24 * 3) }, // 24 vertices for a box
        normal: { array: new Float32Array(24 * 3) },
        uv: { array: new Float32Array(24 * 2) }
      }
      this.index = { array: new Uint16Array(36) } // 36 indices for 12 triangles
    }
    dispose() {}
  },
  SphereGeometry: class MockSphereGeometry {
    constructor(radius = 1, widthSegments = 32, heightSegments = 32) {
      this.isBufferGeometry = true
      const vertexCount = (widthSegments + 1) * (heightSegments + 1)
      this.attributes = {
        position: { array: new Float32Array(vertexCount * 3) },
        normal: { array: new Float32Array(vertexCount * 3) },
        uv: { array: new Float32Array(vertexCount * 2) }
      }
      this.index = { array: new Uint16Array(widthSegments * heightSegments * 6) }
    }
    dispose() {}
  },
  PlaneGeometry: class MockPlaneGeometry {
    constructor(width = 1, height = 1) {
      this.isBufferGeometry = true
      this.attributes = {
        position: { array: new Float32Array(4 * 3) },
        normal: { array: new Float32Array(4 * 3) },
        uv: { array: new Float32Array(4 * 2) }
      }
      this.index = { array: new Uint16Array(6) }
    }
    dispose() {}
  },
  CylinderGeometry: class MockCylinderGeometry {
    constructor(radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 32) {
      this.isBufferGeometry = true
      const vertexCount = radialSegments * 4
      this.attributes = {
        position: { array: new Float32Array(vertexCount * 3) },
        normal: { array: new Float32Array(vertexCount * 3) },
        uv: { array: new Float32Array(vertexCount * 2) }
      }
      this.index = { array: new Uint16Array(radialSegments * 12) }
    }
    dispose() {}
  },
  BufferGeometry: class MockBufferGeometry {
    constructor() {
      this.isBufferGeometry = true
      this.attributes = {}
      this.index = null
    }
    dispose() {}
  },
  Mesh: class MockMesh {
    isObject3D = true
    geometry: any
    material: any
    position: MockVector3
    userData: any
    children: any[]
    parent: any
    
    constructor(geometry: any, material: any) {
      this.geometry = geometry
      this.material = material
      this.position = new MockVector3()
      this.userData = {}
      this.children = []
      this.parent = null
    }
    traverse(callback: (obj: any) => void) {
      callback(this)
      this.children.forEach(child => {
        if (child.traverse) {
          child.traverse(callback)
        }
      })
    }
    clear() {
      this.children = []
    }
  },
  Object3D: class MockObject3D {
    constructor() {
      this.isObject3D = true
      this.children = []
      this.parent = null
    }
    traverse(callback) {
      callback(this)
      this.children.forEach(child => {
        if (child.traverse) {
          child.traverse(callback)
        }
      })
    }
    clear() {
      this.children = []
    }
  },
  // Animation loop constants
  LoopOnce: 2200,
  LoopRepeat: 2201,
  LoopPingPong: 2202,
}))

// Mock React Three Fiber
vi.mock('@react-three/fiber', () => ({
  Canvas: vi.fn(({ children }) => children),
  useFrame: vi.fn(),
  useThree: vi.fn(() => ({
    camera: {},
    scene: {},
    gl: {},
  })),
}))

// Mock React Three Drei
vi.mock('@react-three/drei', () => ({
  useGLTF: vi.fn(() => ({
    scene: {},
    animations: [],
    materials: {},
  })),
  useAnimations: vi.fn(() => ({
    actions: {},
    mixer: {},
  })),
}))