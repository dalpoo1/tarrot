import { memo, useEffect, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CARD_BY_ID } from '../data/cards'
import { useGame } from '../store/game'
import { CARD_H, CARD_T, CARD_W, computePose, type Pose } from './layout'
import { loadCardFaceTexture } from './textures'

const bodyGeo = new RoundedBoxGeometry(CARD_W, CARD_H, CARD_T, 2, 0.05)
const faceGeo = new THREE.PlaneGeometry(CARD_W * 0.992, CARD_H * 0.992)
const hitGeo = new THREE.PlaneGeometry(CARD_W, CARD_H)

interface CardProps {
  id: string
  bodyMat: THREE.Material
  backMat: THREE.Material
}

function CardImpl({ id, bodyMat, backMat }: CardProps) {
  const card = CARD_BY_ID[id]
  const root = useRef<THREE.Group>(null!)
  const flipRef = useRef<THREE.Group>(null!)
  const spinRef = useRef<THREE.Group>(null!)
  const poseRef = useRef<Pose>({ x: 0, y: 0, z: 0, yaw: 0, tilt: 0, flip: Math.PI, spin: 0, scale: 1 })
  const inited = useRef(false)

  const isPicked = useGame((s) => s.picked.some((p) => p.cardId === id))
  const lang = useGame((s) => s.lang)
  const [faceMat, setFaceMat] = useState<THREE.MeshStandardMaterial | null>(null)

  useEffect(() => {
    if (!isPicked) return
    let alive = true
    loadCardFaceTexture(card, lang)
      .then((tex) => {
        if (!alive) return
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.58,
          metalness: 0.02,
          alphaTest: 0.5,
          emissive: new THREE.Color('#ffe2b8'),
          emissiveMap: tex,
          emissiveIntensity: 0.16,
        })
        setFaceMat(mat)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [isPicked, card, lang])

  useFrame((_, delta) => {
    const g = root.current
    if (!g) return
    const pose = poseRef.current
    computePose(id, pose)
    const dt = Math.min(delta, 0.05)

    if (!inited.current) {
      inited.current = true
      g.position.set(pose.x, pose.y, pose.z)
      g.rotation.set(0, pose.yaw, 0)
      flipRef.current.rotation.y = pose.flip
      spinRef.current.rotation.z = pose.spin
      g.scale.setScalar(pose.scale)
      return
    }

    g.position.x = THREE.MathUtils.damp(g.position.x, pose.x, 6.0, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, pose.y, 6.0, dt)
    g.position.z = THREE.MathUtils.damp(g.position.z, pose.z, 6.0, dt)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pose.yaw, 6.5, dt)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pose.tilt, 7.0, dt)
    flipRef.current.rotation.y = THREE.MathUtils.damp(flipRef.current.rotation.y, pose.flip, 8.5, dt)
    spinRef.current.rotation.z = THREE.MathUtils.damp(spinRef.current.rotation.z, pose.spin, 8.5, dt)
    const sc = THREE.MathUtils.damp(g.scale.x, pose.scale, 8.0, dt)
    g.scale.setScalar(sc)
  })

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const s = useGame.getState()
    if (s.phase === 'pick' && s.offer.includes(id)) {
      s.setHovered(id)
      document.body.style.cursor = 'pointer'
    }
  }

  const onPointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const s = useGame.getState()
    if (s.hoveredId === id) {
      s.setHovered(null)
      if (document.body.style.cursor === 'pointer') document.body.style.cursor = ''
    }
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const s = useGame.getState()
    if (s.phase === 'pick' && s.offer.includes(id)) s.pickCard(id)
  }

  return (
    <group ref={root}>
      <group rotation-x={-Math.PI / 2}>
        <group ref={flipRef}>
          <group ref={spinRef}>
            <mesh geometry={bodyGeo} material={bodyMat} />
            {isPicked && faceMat && (
              <mesh geometry={faceGeo} material={faceMat} position-z={CARD_T / 2 + 0.0009} />
            )}
            <mesh geometry={faceGeo} material={backMat} rotation-y={Math.PI} position-z={-(CARD_T / 2 + 0.0009)} />
            <mesh
              geometry={hitGeo}
              position-z={0.001}
              onPointerOver={onPointerOver}
              onPointerOut={onPointerOut}
              onClick={onClick}
            >
              <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export const Card = memo(CardImpl)
