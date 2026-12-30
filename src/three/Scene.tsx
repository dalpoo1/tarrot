import { useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { STRINGS } from '../i18n/strings'
import { useGame } from '../store/game'
import { CameraRig, CAMERA_FOV } from './CameraRig'
import { Cats } from './Cats'
import { Deck } from './Deck'
import { Lights, TableSet } from './Table'
import { ensureFonts } from './textures'

/* ------------------------------------------------------------------ */
/* Interaksi meja: seret untuk mengintip sedikit                       */
/* ------------------------------------------------------------------ */

const drag = {
  active: false,
  pointerId: -1,
  lastX: 0,
  lastY: 0,
  yaw: 0,
  pitch: 0,
  targetYaw: 0,
  targetPitch: 0,
}

function DragController() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const el = gl.domElement
    const onDown = (e: PointerEvent) => {
      const s = useGame.getState()
      if (s.reducedMotion || !(s.phase === 'menu' || s.phase === 'pick')) return
      drag.active = true
      drag.pointerId = e.pointerId
      drag.lastX = e.clientX
      drag.lastY = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return
      const dx = e.clientX - drag.lastX
      const dy = e.clientY - drag.lastY
      drag.lastX = e.clientX
      drag.lastY = e.clientY
      drag.targetYaw = THREE.MathUtils.clamp(drag.targetYaw + dx * 0.0034, -0.34, 0.34)
      drag.targetPitch = THREE.MathUtils.clamp(drag.targetPitch + dy * 0.0016, -0.055, 0.075)
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === drag.pointerId) drag.active = false
    }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [gl])
  return null
}

function TableRig({ children }: { children: ReactNode }) {
  const rig = useRef<THREE.Group>(null!)
  useFrame((_, delta) => {
    const s = useGame.getState()
    const dt = Math.min(delta, 0.05)
    const canDrag = !s.reducedMotion && (s.phase === 'menu' || s.phase === 'pick')
    if (!canDrag) {
      drag.targetYaw = 0
      drag.targetPitch = 0
      drag.active = false
    }
    drag.yaw = THREE.MathUtils.damp(drag.yaw, drag.targetYaw, 5, dt)
    drag.pitch = THREE.MathUtils.damp(drag.pitch, drag.targetPitch, 5, dt)
    rig.current.rotation.y = drag.yaw
    rig.current.rotation.x = drag.pitch
  })
  return <group ref={rig}>{children}</group>
}

/* ------------------------------------------------------------------ */
/* Jembatan: ukuran layar, font, dan sinyal siap                       */
/* ------------------------------------------------------------------ */

function SceneBridge() {
  const size = useThree((s) => s.size)
  const setViewport = useGame((s) => s.setViewport)
  const markSceneReady = useGame((s) => s.markSceneReady)

  useEffect(() => {
    setViewport(size.width, size.height)
  }, [size, setViewport])

  useEffect(() => {
    let cancelled = false
    const started = performance.now()
    ensureFonts().then(() => {
      const wait = Math.max(0, 750 - (performance.now() - started))
      window.setTimeout(() => {
        if (!cancelled) markSceneReady()
      }, wait)
    })
    return () => {
      cancelled = true
    }
  }, [markSceneReady])

  return null
}

function WebGLFallback() {
  const markSceneReady = useGame((s) => s.markSceneReady)
  const lang = useGame((s) => s.lang)
  useEffect(() => {
    markSceneReady()
  }, [markSceneReady])
  return (
    <div className="webgl-fallback" role="status">
      <p>{STRINGS[lang].webgl}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Kanvas 3D                                                           */
/* ------------------------------------------------------------------ */

export default function Scene() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: CAMERA_FOV, near: 0.1, far: 80, position: [0, 5.9, 7.75] }}
      fallback={<WebGLFallback />}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.08
      }}
    >
      <color attach="background" args={['#070514']} />
      <fogExp2 attach="fog" args={['#080614', 0.04]} />

      <SceneBridge />
      <DragController />
      <Lights />
      <CameraRig />

      <TableRig>
        <TableSet />
        <Deck />
        <Cats />
      </TableRig>

      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.62} luminanceThreshold={0.78} luminanceSmoothing={0.28} radius={0.74} />
        <Vignette eskil={false} offset={0.24} darkness={0.72} />
        <Noise premultiply opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} />
      </EffectComposer>
    </Canvas>
  )
}
