import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CARDS } from '../data/cards'
import { useGame } from '../store/game'
import { Card } from './Card'
import { computePose, slotPos, type Pose } from './layout'
import { createCardBackTexture, createDotTexture } from './textures'

const MAX_SLOTS = 5

/** Tumpukan 78 kartu + semua lapisan cahaya (hover, kartu terbuka, sorotan). */
export function Deck() {
  const backTex = useMemo(() => createCardBackTexture(), [])
  const dotTex = useMemo(() => createDotTexture(), [])

  const bodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#efe2c4', roughness: 0.72, metalness: 0.04 }),
    [],
  )
  const backMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: backTex,
        roughness: 0.4,
        metalness: 0.35,
        emissive: new THREE.Color('#4a3890'),
        emissiveMap: backTex,
        emissiveIntensity: 0.22,
      }),
    [backTex],
  )

  useEffect(() => {
    return () => {
      bodyMat.dispose()
      backMat.dispose()
      backTex.dispose()
      dotTex.dispose()
    }
  }, [bodyMat, backMat, backTex, dotTex])

  const hoverRef = useRef<THREE.Mesh>(null!)
  const hoverMatRef = useRef<THREE.MeshBasicMaterial>(null!)
  const glowRefs = useRef<Array<THREE.Mesh | null>>([])
  const glowMats = useRef<Array<THREE.MeshBasicMaterial | null>>([])
  const ringRef = useRef<THREE.Mesh>(null!)
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null!)
  const burstRef = useRef<THREE.PointLight>(null!)
  const pose = useRef<Pose>({ x: 0, y: 0, z: 0, yaw: 0, tilt: 0, flip: 0, spin: 0, scale: 1 }).current

  useFrame((state, delta) => {
    const s = useGame.getState()
    const dt = Math.min(delta, 0.05)
    const now = performance.now()
    const t = state.clock.elapsedTime

    // 1. Pendaran di bawah kartu yang sedang di-hover.
    const hover = hoverRef.current
    const hoverMat = hoverMatRef.current
    const hoverId = s.phase === 'pick' ? s.hoveredId : null
    let hoverTarget = 0
    if (hoverId) {
      computePose(hoverId, pose)
      hover.position.set(pose.x, 0.04, pose.z + 0.2)
      hoverTarget = 0.6
    }
    hoverMat.opacity = THREE.MathUtils.damp(hoverMat.opacity, hoverTarget, 10, dt)
    hover.visible = hoverMat.opacity > 0.01

    // 2. Pendaran kartu yang sudah terbuka + kilatan saat dibalik.
    for (let i = 0; i < MAX_SLOTS; i++) {
      const mesh = glowRefs.current[i]
      const mat = glowMats.current[i]
      if (!mesh || !mat) continue
      const pick = s.picked[i]
      const revealed = Boolean(pick) && i < s.revealed
      let target = 0
      let flash = 0
      if (revealed) {
        target = s.focusedSlot === i ? 0.34 : 0.2
        if (s.revealed - 1 === i) flash = Math.max(0, 1 - (now - s.flipEpoch) / 1000)
        const pos = slotPos(s.spreadId, i, s.viewport.portrait)
        mesh.position.set(pos[0], 0.026, pos[2])
        mesh.scale.setScalar(1 + flash * 0.25)
        target += flash * 0.62
      }
      mat.opacity = THREE.MathUtils.damp(mat.opacity, target, 9, dt)
      mesh.visible = mat.opacity > 0.01
    }

    // 3. Cincin sorotan di bawah kartu yang dipilih.
    const ring = ringRef.current
    const ringMat = ringMatRef.current
    const focus = s.focusedSlot
    const focusValid = focus !== null && focus >= 0 && focus < s.picked.length && focus < s.revealed
    let ringTarget = 0
    if (focusValid) {
      const pos = slotPos(s.spreadId, focus, s.viewport.portrait)
      ring.position.set(pos[0], 0.03, pos[2])
      ringTarget = 0.34 + Math.sin(t * 2.4) * 0.08
    }
    ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, ringTarget, 9, dt)
    ring.visible = ringMat.opacity > 0.01

    // 4. Kilat cahaya saat kartu terakhir dibalik.
    const burst = burstRef.current
    const lastSlot = s.revealed - 1
    if (lastSlot >= 0 && lastSlot < s.picked.length) {
      const flash = Math.max(0, 1 - (now - s.flipEpoch) / 950)
      if (flash > 0) {
        const pos = slotPos(s.spreadId, lastSlot, s.viewport.portrait)
        burst.position.set(pos[0], 1.05, pos[2] + 0.2)
      }
      burst.intensity = 34 * flash * flash
    } else {
      burst.intensity = 0
    }
  })

  return (
    <group>
      {CARDS.map((card) => (
        <Card key={card.id} id={card.id} bodyMat={bodyMat} backMat={backMat} />
      ))}

      {/* Pendaran hover */}
      <mesh ref={hoverRef} rotation-x={-Math.PI / 2} visible={false} renderOrder={1}>
        <planeGeometry args={[1.7, 2.2]} />
        <meshBasicMaterial
          ref={hoverMatRef}
          map={dotTex}
          color="#f3c56d"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Pendaran kartu terbuka */}
      {Array.from({ length: MAX_SLOTS }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            glowRefs.current[i] = el
          }}
          rotation-x={-Math.PI / 2}
          visible={false}
          renderOrder={0}
        >
          <planeGeometry args={[1.75, 2.45]} />
          <meshBasicMaterial
            ref={(el) => {
              glowMats.current[i] = el
            }}
            map={dotTex}
            color="#ffbf66"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Cincin sorotan */}
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} scale={[1, 1.34, 1]} visible={false} renderOrder={2}>
        <ringGeometry args={[0.6, 0.628, 80]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#e7b75f"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <pointLight ref={burstRef} color="#ffd9a0" intensity={0} distance={7} decay={2} />
    </group>
  )
}
