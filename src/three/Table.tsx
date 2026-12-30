import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../store/game'
import { DECK_POS, TABLE_RADIUS } from './layout'
import { createDotTexture, createTableTexture } from './textures'

const BRASS = { color: '#c9973f', metalness: 0.92, roughness: 0.3, emissive: '#3d2607', emissiveIntensity: 0.55 } as const

/* ------------------------------------------------------------------ */
/* Lilin                                                               */
/* ------------------------------------------------------------------ */

function Candle({
  position,
  scale = 1,
  seed = 0,
  dot,
}: {
  position: [number, number, number]
  scale?: number
  seed?: number
  dot: THREE.Texture
}) {
  const light = useRef<THREE.PointLight>(null!)
  const flame = useRef<THREE.Mesh>(null!)
  const core = useRef<THREE.Mesh>(null!)
  const halo = useRef<THREE.Sprite>(null!)
  const haloMat = useRef<THREE.SpriteMaterial>(null!)

  useFrame((state) => {
    const t = state.clock.elapsedTime + seed
    const flick = 0.86 + 0.1 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 17.3 + seed) + 0.04 * Math.sin(t * 4.3)
    light.current.intensity = 10.5 * scale * flick
    flame.current.scale.set(0.07 * (0.94 + 0.08 * Math.sin(t * 12)), 0.17 * flick, 0.07 * (0.94 + 0.06 * Math.cos(t * 10)))
    flame.current.rotation.z = 0.1 * Math.sin(t * 6.3)
    core.current.scale.set(0.035, 0.085 * flick, 0.035)
    haloMat.current.opacity = 0.42 * flick
  })

  return (
    <group position={position} scale={scale}>
      {/* Piring kuningan */}
      <mesh position-y={0.035}>
        <cylinderGeometry args={[0.36, 0.4, 0.07, 28]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <mesh position-y={0.078}>
        <cylinderGeometry args={[0.2, 0.24, 0.028, 24]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {/* Batang lilin */}
      <mesh position-y={0.45}>
        <cylinderGeometry args={[0.135, 0.15, 0.72, 24]} />
        <meshStandardMaterial color="#f0e0c0" roughness={0.55} emissive="#ff9d45" emissiveIntensity={0.16} />
      </mesh>
      <mesh position-y={0.815} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.14, 20, 12]} />
        <meshStandardMaterial color="#f4e6c8" roughness={0.5} emissive="#ff9d45" emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[0.025, 0.86, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.09, 6]} />
        <meshBasicMaterial color="#2a1608" />
      </mesh>
      {/* Nyala */}
      <mesh ref={flame} position-y={0.99} scale={[0.07, 0.17, 0.07]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#ff9a3d" transparent opacity={0.95} toneMapped={false} />
      </mesh>
      <mesh ref={core} position-y={0.955} scale={[0.035, 0.085, 0.035]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial color="#fff0c2" toneMapped={false} />
      </mesh>
      <sprite ref={halo} position={[0, 1.0, 0]} scale={[1.45, 1.45, 1]}>
        <spriteMaterial
          ref={haloMat}
          map={dot}
          color="#ffa24a"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
      <pointLight ref={light} position={[0, 1.12, 0.16]} color="#ffb45e" intensity={10} distance={11} decay={2} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Lingkaran astrolabe di sekitar dek                                  */
/* ------------------------------------------------------------------ */

const TICKS = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2
  const r = 1.615
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r,
    ry: a,
    len: i % 4 === 0 ? 0.15 : i % 2 === 0 ? 0.085 : 0.05,
  }
})
const GEMS = [0, 1, 2, 3].map((i) => {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4
  return [Math.sin(a) * 1.615, Math.cos(a) * 1.615] as const
})

function Astrolabe() {
  const spin = useRef<THREE.Group>(null!)
  const speed = useRef(0.09)

  useFrame((_, delta) => {
    const s = useGame.getState()
    const dt = Math.min(delta, 0.05)
    const target = s.reducedMotion ? 0.02 : s.phase === 'shuffle' ? 6.2 : s.phase === 'reveal' ? 0.85 : 0.09
    speed.current = THREE.MathUtils.damp(speed.current, target, 2.0, dt)
    spin.current.rotation.y += speed.current * dt
  })

  return (
    <group position={[DECK_POS.x, 0.014, DECK_POS.z]}>
      <mesh rotation-x={-Math.PI / 2}>
        <torusGeometry args={[1.74, 0.026, 12, 110]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <torusGeometry args={[1.56, 0.009, 8, 110]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <group ref={spin}>
        {TICKS.map((tk, i) => (
          <mesh key={i} position={[tk.x, 0.002, tk.z]} rotation-y={tk.ry}>
            <boxGeometry args={[0.022, 0.006, tk.len]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        ))}
        {GEMS.map(([x, z], i) => (
          <mesh key={`g${i}`} position={[x, 0.012, z]} rotation={[-Math.PI / 2, Math.PI / 4, 0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Kristal kecil & debu                                                */
/* ------------------------------------------------------------------ */

function Crystals() {
  return (
    <group>
      <mesh position={[4.12, 0.2, 0.9]} rotation={[0.2, 0.5, 0.3]} scale={[1, 1.9, 1]}>
        <octahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial color="#8f7bf0" roughness={0.15} metalness={0.2} emissive="#5b3fd6" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[4.42, 0.13, 0.62]} rotation={[-0.3, 0.2, 0.5]} scale={[1, 1.5, 1]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#6fd0b1" roughness={0.15} metalness={0.2} emissive="#2e9b7c" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[-4.1, 0.16, 0.75]} rotation={[0.5, 0.1, -0.35]} scale={[1, 1.7, 1]}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#f0b95e" roughness={0.18} metalness={0.3} emissive="#c47a22" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

const DUST_COUNT = 170

function Dust({ dot }: { dot: THREE.Texture }) {
  const ref = useRef<THREE.Points>(null!)
  const geo = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3)
    let seed = 1234567
    const rnd = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < DUST_COUNT; i++) {
      const rad = 1.0 + rnd() * 5.8
      const a = rnd() * Math.PI * 2
      pos[i * 3] = Math.cos(a) * rad
      pos[i * 3 + 1] = 0.25 + rnd() * 3.6
      pos[i * 3 + 2] = Math.sin(a) * rad * 0.9 - 0.3
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])

  useEffect(() => () => geo.dispose(), [geo])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.02
    ref.current.position.y = Math.sin(t * 0.24) * 0.09
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        map={dot}
        color="#f2d49a"
        size={0.085}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

/* ------------------------------------------------------------------ */
/* Meja lengkap                                                        */
/* ------------------------------------------------------------------ */

export function TableSet() {
  const tableTex = useMemo(() => createTableTexture(), [])
  const dot = useMemo(() => createDotTexture(), [])

  useEffect(() => {
    return () => {
      tableTex.dispose()
      dot.dispose()
    }
  }, [tableTex, dot])

  return (
    <group>
      {/* Permukaan meja beludru */}
      <mesh rotation-x={-Math.PI / 2} position-y={0}>
        <circleGeometry args={[TABLE_RADIUS, 96]} />
        <meshStandardMaterial map={tableTex} roughness={0.86} metalness={0.06} color="#ffffff" />
      </mesh>
      {/* Bibir meja kayu & pinggiran kuningan */}
      <mesh rotation-x={Math.PI / 2} position-y={0.0}>
        <torusGeometry args={[TABLE_RADIUS, 0.17, 16, 120]} />
        <meshStandardMaterial color="#3b2418" roughness={0.42} metalness={0.18} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <torusGeometry args={[TABLE_RADIUS - 0.27, 0.026, 10, 120]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <mesh position-y={-0.42}>
        <cylinderGeometry args={[TABLE_RADIUS - 0.06, TABLE_RADIUS - 0.4, 0.8, 64, 1, true]} />
        <meshStandardMaterial color="#140c1c" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* Lantai gelap jauh di bawah */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.85}>
        <circleGeometry args={[26, 48]} />
        <meshStandardMaterial color="#07050f" roughness={1} />
      </mesh>

      <Astrolabe />

      <Candle position={[-3.62, 0, -1.62]} scale={1} seed={0.4} dot={dot} />
      <Candle position={[3.66, 0, -0.95]} scale={0.92} seed={2.1} dot={dot} />
      <Candle position={[4.05, 0, 1.95]} scale={0.72} seed={4.3} dot={dot} />

      <Crystals />
      <Dust dot={dot} />
    </group>
  )
}

/** Pencahayaan panggung: indigo dingin dari belakang, keemasan hangat dari atas & lilin. */
export function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} color="#7a6bd6" />
      <hemisphereLight args={['#8a7cff', '#160f2c', 0.55]} />
      <spotLight position={[0, 8.6, 3.6]} angle={0.74} penumbra={0.9} intensity={230} distance={24} decay={2} color="#ffd8a6" />
      <pointLight position={[0, 2.3, 3.4]} intensity={14} distance={11} decay={2} color="#ffcf9a" />
      <directionalLight position={[-4, 5, -6]} intensity={1.25} color="#7d86ff" />
    </>
  )
}
