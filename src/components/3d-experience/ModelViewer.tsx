import { Suspense, useRef, useLayoutEffect, useEffect, useMemo } from 'react'
import type { FC } from 'react'
import { Canvas, useFrame, useThree, invalidate } from '@react-three/fiber'
import { OrbitControls, useGLTF, useProgress, Html, Environment, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { ModelViewerProps, GLBModelData, Annotation } from './types'

const deg2rad = (d: number) => (d * Math.PI) / 180
const PARALLAX_MAG = 0.03
const PARALLAX_EASE = 0.08
const HOVER_MAG = deg2rad(4)
const HOVER_EASE = 0.1

// Loading component
const Loader: FC = () => {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="text-white text-center">
        <div className="mb-2 text-sm">Loading Model...</div>
        <div className="w-32 h-1 bg-gray-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 text-xs text-gray-400">{Math.round(progress)}%</div>
      </div>
    </Html>
  )
}

// Desktop controls
const DesktopControls: FC<{
  pivot: THREE.Vector3
  min: number
  max: number
  zoomEnabled: boolean
}> = ({ pivot, min, max, zoomEnabled }) => {
  const ref = useRef<any>(null)
  useFrame(() => ref.current?.target.copy(pivot))
  return (
    <OrbitControls
      ref={ref}
      makeDefault
      enablePan={false}
      enableRotate={true}
      enableZoom={zoomEnabled}
      minDistance={min}
      maxDistance={max}
    />
  )
}

// Model inner component
interface ModelInnerProps {
  url: string
  scrollProgress: number
  pivot: THREE.Vector3
  enableMouseParallax: boolean
  enableHoverRotation: boolean
  autoRotate: boolean
  autoRotateSpeed: number
  onLoaded?: (data: GLBModelData) => void
  onError?: (error: Error) => void
}

const ModelInner: FC<ModelInnerProps> = ({
  url,
  scrollProgress,
  pivot,
  enableMouseParallax,
  enableHoverRotation,
  autoRotate,
  autoRotateSpeed,
  onLoaded,
  onError
}) => {
  const outer = useRef<THREE.Group>(null!)
  const inner = useRef<THREE.Group>(null!)
  const { camera } = useThree()
  
  const tPar = useRef({ x: 0, y: 0 })
  const cPar = useRef({ x: 0, y: 0 })
  const tHov = useRef({ x: 0, y: 0 })
  const cHov = useRef({ x: 0, y: 0 })
  
  const pivotW = useRef(new THREE.Vector3())

  // Load the GLB model
  const { scene, animations, materials, cameras: modelCameras } = useGLTF(url)
  
  const content = useMemo(() => scene.clone(), [scene])

  // Setup model on load
  useLayoutEffect(() => {
    if (!content) return
    
    const g = inner.current
    g.updateWorldMatrix(true, true)
    
    const box = new THREE.Box3().setFromObject(g)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const s = 1 / (sphere.radius * 2)
    
    g.position.set(-sphere.center.x, -sphere.center.y, -sphere.center.z)
    g.scale.setScalar(s)
    
    // Enable shadows on meshes
    g.traverse((o: any) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    
    g.getWorldPosition(pivotW.current)
    pivot.copy(pivotW.current)
    
    // Auto-frame camera
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const persp = camera as THREE.PerspectiveCamera
      const fitR = sphere.radius * s
      const d = (fitR * 1.5) / Math.sin((persp.fov * Math.PI) / 180 / 2)
      persp.position.set(pivotW.current.x + d * 0.3, pivotW.current.y + d * 0.2, pivotW.current.z + d)
      persp.near = d / 100
      persp.far = d * 100
      persp.updateProjectionMatrix()
    }
    
    // Extract annotations
    const extractedAnnotations: Annotation[] = []
    content.traverse((child) => {
      if (child.userData?.annotation) {
        const annotationData = child.userData.annotation
        extractedAnnotations.push({
          id: annotationData.id || `annotation_${extractedAnnotations.length}`,
          position: child.position.clone(),
          target: child.position.clone(),
          cameraPosition: annotationData.cameraPosition 
            ? new THREE.Vector3().fromArray(annotationData.cameraPosition)
            : child.position.clone().add(new THREE.Vector3(0, 0, 5)),
          title: annotationData.title,
          description: annotationData.description,
          metadata: annotationData.metadata || {}
        })
      }
    })
    
    // Notify parent
    const modelData: GLBModelData = {
      scene: content,
      animations,
      annotations: extractedAnnotations,
      materials: materials ? Object.values(materials) : [],
      cameras: modelCameras ? Object.values(modelCameras) : []
    }
    
    onLoaded?.(modelData)
    
    console.log('Model loaded:', {
      boundingSphere: sphere,
      scale: s,
      animations: animations.length
    })
  }, [content, camera, pivot, animations, materials, modelCameras, onLoaded])

  // Mouse parallax and hover effects
  useEffect(() => {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    if (isTouch) return
    
    const handleMouseMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = (e.clientY / window.innerHeight) * 2 - 1
      
      if (enableMouseParallax) {
        tPar.current = { x: -nx * PARALLAX_MAG, y: -ny * PARALLAX_MAG }
      }
      if (enableHoverRotation) {
        tHov.current = { x: ny * HOVER_MAG, y: nx * HOVER_MAG }
      }
      invalidate()
    }
    
    window.addEventListener('pointermove', handleMouseMove)
    return () => window.removeEventListener('pointermove', handleMouseMove)
  }, [enableMouseParallax, enableHoverRotation])

  // Animation frame
  useFrame((_, dt) => {
    let needsUpdate = false
    
    // Parallax easing
    cPar.current.x += (tPar.current.x - cPar.current.x) * PARALLAX_EASE
    cPar.current.y += (tPar.current.y - cPar.current.y) * PARALLAX_EASE
    
    // Hover rotation easing
    const phx = cHov.current.x
    const phy = cHov.current.y
    cHov.current.x += (tHov.current.x - cHov.current.x) * HOVER_EASE
    cHov.current.y += (tHov.current.y - cHov.current.y) * HOVER_EASE
    
    // Apply position offset
    const ndc = pivotW.current.clone().project(camera)
    ndc.x += cPar.current.x
    ndc.y += cPar.current.y
    outer.current.position.copy(ndc.unproject(camera))
    
    // Apply hover rotation
    outer.current.rotation.x += cHov.current.x - phx
    outer.current.rotation.y += cHov.current.y - phy
    
    // Auto rotate based on scroll progress (0-360 degrees over full scroll)
    if (autoRotate) {
      outer.current.rotation.y = scrollProgress * Math.PI * 2 * autoRotateSpeed
      needsUpdate = true
    }
    
    // Check if we need to keep updating
    if (
      Math.abs(cPar.current.x - tPar.current.x) > 1e-4 ||
      Math.abs(cPar.current.y - tPar.current.y) > 1e-4 ||
      Math.abs(cHov.current.x - tHov.current.x) > 1e-4 ||
      Math.abs(cHov.current.y - tHov.current.y) > 1e-4
    ) {
      needsUpdate = true
    }
    
    if (needsUpdate) invalidate()
  })

  if (!content) return null

  return (
    <group ref={outer}>
      <group ref={inner}>
        <primitive object={content} />
      </group>
    </group>
  )
}


// Main ModelViewer component
export const ModelViewer: FC<ModelViewerProps> = ({
  modelPath,
  scrollProgress,
  onLoad,
  onError,
}) => {
  const pivot = useRef(new THREE.Vector3()).current
  const contactRef = useRef<THREE.Mesh>(null)

  // Preload model
  useEffect(() => {
    useGLTF.preload(modelPath)
  }, [modelPath])

  const handleModelLoaded = (data: GLBModelData) => {
    onLoad?.(data.annotations)
  }

  return (
    <div className="w-full h-full relative" style={{ touchAction: 'pan-y pinch-zoom' }}>
      <Canvas
        shadows
        frameloop="demand"
        gl={{ 
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: false,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.2
          gl.outputColorSpace = THREE.SRGBColorSpace
        }}
        camera={{ fov: 50, position: [0, 0, 3], near: 0.01, far: 1000 }}
        style={{ 
          width: '100%', 
          height: '100%', 
          background: '#000',
          touchAction: 'pan-y pinch-zoom' 
        }}
      >
        {/* Environment lighting - sunset gives warm, vibrant colors */}
        <Environment preset="sunset" background={false} />
        
        {/* Three-point lighting setup */}
        <ambientLight intensity={0.4} />
        <directionalLight 
          position={[5, 8, 5]} 
          intensity={1.2} 
          castShadow 
          shadow-mapSize={[2048, 2048]}
        />
        <directionalLight position={[-5, 3, 5]} intensity={0.6} />
        <directionalLight position={[0, 5, -8]} intensity={0.4} />
        
        {/* Contact shadow for grounding */}
        <ContactShadows 
          ref={contactRef as any} 
          position={[0, -0.5, 0]} 
          opacity={0.4} 
          scale={10} 
          blur={2.5} 
        />
        
        <Suspense fallback={<Loader />}>
          <ModelInner
            url={modelPath}
            scrollProgress={scrollProgress}
            pivot={pivot}
            enableMouseParallax={true}
            enableHoverRotation={true}
            autoRotate={true}
            autoRotateSpeed={0.5}
            onLoaded={handleModelLoaded}
            onError={onError}
          />
        </Suspense>
        
        {/* Desktop controls */}
        <DesktopControls 
          pivot={pivot} 
          min={0.5} 
          max={10} 
          zoomEnabled={true} 
        />
      </Canvas>
    </div>
  )
}

// Default export for compatibility
export default ModelViewer
