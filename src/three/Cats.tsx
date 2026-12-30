import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { sound } from '../audio/sound'
import { STRINGS } from '../i18n/strings'
import { useGame } from '../store/game'
import { createDotTexture } from './textures'

/**
 * Dua penjaga meja: Kopi (tuxedo, kiri) dan Susu (siamese, kanan).
 * Duduk di luar lingkaran astrolabe menghadap ke tengah meja. Bisa diklik:
 * melompat kecil, menoleh, mengibaskan ekor, mengeong, dan menampilkan gelembung kata.
 */

export type CatKind = 'tuxedo' | 'siamese'

const SPHERE = new THREE.SphereGeometry(1, 24, 16)
const WHISKER_GEO = new THREE.CylinderGeometry(0.0024, 0.0044, 0.21, 5)

/** Posisi dasar kucing (x, z) untuk desktop & potret. */
export function catSpots(portrait: boolean): Record<CatKind, [number, number]> {
  return portrait ? { tuxedo: [-1.72, -0.78], siamese: [1.72, -0.78] } : { tuxedo: [-2.2, -0.55], siamese: [2.2, -0.55] }
}

const TAILS: Record<
  CatKind,
  { pivot: [number, number, number]; pts: Array<[number, number, number]>; radius: number; tip?: [number, number, number] }
> = {
  tuxedo: {
    pivot: [0.2, 0.12, -0.26],
    pts: [
      [0.2, 0.12, -0.26],
      [0.42, 0.075, -0.16],
      [0.52, 0.06, 0.06],
      [0.45, 0.06, 0.29],
      [0.31, 0.07, 0.41],
      [0.14, 0.11, 0.44],
    ],
    radius: 0.058,
    tip: [0.14, 0.11, 0.44],
  },
  siamese: {
    pivot: [0.18, 0.1, -0.24],
    pts: [
      [0.18, 0.1, -0.24],
      [0.36, 0.07, -0.14],
      [0.43, 0.055, 0.05],
      [0.35, 0.055, 0.26],
      [0.17, 0.06, 0.36],
      [-0.02, 0.07, 0.34],
    ],
    radius: 0.046,
  },
}

interface Bubble {
  id: number
  name: string
  text: string
}

interface CatProps {
  kind: CatKind
  x: number
  z: number
  yaw: number
  hovered: boolean
  bubble: Bubble | null
  dot: THREE.Texture
  onHover: (kind: CatKind, enter: boolean) => void
  onReact: (kind: CatKind) => void
}

function buildMaterials(kind: CatKind) {
  const std = (color: string, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...extra })
  if (kind === 'tuxedo') {
    return {
      fur: std('#241e31', 0.7),
      chest: std('#f2ecdf', 0.82),
      leg: std('#f2ecdf', 0.82),
      paw: std('#f2ecdf', 0.82),
      muzzle: std('#f2ecdf', 0.85),
      ear: std('#241e31', 0.72),
      tail: std('#241e31', 0.72),
      tailTip: std('#f2ecdf', 0.82),
      earInner: new THREE.MeshStandardMaterial({ color: '#e18893', roughness: 0.6 }),
      nose: new THREE.MeshStandardMaterial({ color: '#f2a3ad', roughness: 0.45 }),
      eyeRim: new THREE.MeshStandardMaterial({ color: '#110d19', roughness: 0.5 }),
      eye: new THREE.MeshStandardMaterial({ color: '#e6d468', emissive: '#8c7a1c', emissiveIntensity: 0.42, roughness: 0.25 }),
      pupil: new THREE.MeshBasicMaterial({ color: '#07060c' }),
      highlight: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      whisker: new THREE.MeshBasicMaterial({ color: '#f6f0e4' }),
    }
  }
  return {
    fur: std('#f0e1c6', 0.82),
    chest: std('#faf1df', 0.86),
    leg: std('#f0e1c6', 0.82),
    paw: std('#4b3428', 0.7),
    muzzle: std('#4b3428', 0.7),
    ear: std('#4b3428', 0.72),
    tail: std('#4b3428', 0.72),
    tailTip: std('#4b3428', 0.72),
    earInner: new THREE.MeshStandardMaterial({ color: '#8b6a5c', roughness: 0.6 }),
    nose: new THREE.MeshStandardMaterial({ color: '#2c1d18', roughness: 0.45 }),
    eyeRim: new THREE.MeshStandardMaterial({ color: '#2a1e1a', roughness: 0.5 }),
    eye: new THREE.MeshStandardMaterial({ color: '#9adcf8', emissive: '#3787b5', emissiveIntensity: 0.3, roughness: 0.25 }),
    pupil: new THREE.MeshBasicMaterial({ color: '#06101a' }),
    highlight: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    whisker: new THREE.MeshBasicMaterial({ color: '#fbf4e6' }),
  }
}

const WHISKER_TILTS = [-0.22, 0.02, 0.26]

function CatImpl({ kind, x, z, yaw, hovered, bubble, dot, onHover, onReact }: CatProps) {
  const hopRef = useRef<THREE.Group>(null!)
  const bodyRef = useRef<THREE.Group>(null!)
  const headRef = useRef<THREE.Group>(null!)
  const tailRef = useRef<THREE.Group>(null!)
  const earLRef = useRef<THREE.Group>(null!)
  const earRRef = useRef<THREE.Group>(null!)
  const eyeLRef = useRef<THREE.Group>(null!)
  const eyeRRef = useRef<THREE.Group>(null!)
  const glowRef = useRef<THREE.Mesh>(null!)
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null!)

  const reactAt = useRef(-9999)
  const blinkLid = useRef(1)
  const twitch = useRef(0)
  const phase = kind === 'tuxedo' ? 0.6 : 2.4
  const breatheOffset = kind === 'tuxedo' ? 0 : 1.7

  const mats = useMemo(() => buildMaterials(kind), [kind])
  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose())
    }
  }, [mats])

  const tailDef = TAILS[kind]
  const tailGeo = useMemo(() => {
    const [px, py, pz] = tailDef.pivot
    const curve = new THREE.CatmullRomCurve3(tailDef.pts.map(([tx, ty, tz]) => new THREE.Vector3(tx - px, ty - py, tz - pz)))
    return new THREE.TubeGeometry(curve, 30, tailDef.radius, 8, false)
  }, [tailDef])
  useEffect(() => () => tailGeo.dispose(), [tailGeo])

  const tailTipLocal = tailDef.tip
    ? ([tailDef.tip[0] - tailDef.pivot[0], tailDef.tip[1] - tailDef.pivot[1], tailDef.tip[2] - tailDef.pivot[2]] as [number, number, number])
    : null

  const slim = kind === 'siamese'
  const hipScale: [number, number, number] = slim ? [0.33, 0.34, 0.38] : [0.37, 0.35, 0.41]
  const torsoScale: [number, number, number] = slim ? [0.27, 0.39, 0.265] : [0.31, 0.37, 0.29]
  const headPivotY = slim ? 0.93 : 0.9
  const eyeZ = slim ? 0.256 : 0.238

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const now = performance.now()
    const el = (now - reactAt.current) / 1000

    // Reaksi klik: lompat kecil, kepala miring, ekor mengibas cepat.
    let hopY = 0
    let tilt = 0
    let lookUp = 0
    let tailBoost = 0
    const reacting = el >= 0 && el < 1.15
    if (reacting) {
      if (el < 0.42) hopY = Math.sin((el / 0.42) * Math.PI) * 0.15
      const rise = Math.min(1, el / 0.2)
      const fall = el > 0.8 ? Math.max(0, 1 - (el - 0.8) / 0.35) : 1
      const k = rise * fall
      tilt = 0.3 * k * (kind === 'tuxedo' ? 1 : -1)
      lookUp = -0.14 * k
      tailBoost = Math.sin(el * 16) * Math.exp(-el * 2.4) * 0.3
    }

    hopRef.current.position.y = THREE.MathUtils.damp(hopRef.current.position.y, hopY, 22, dt)

    // Napas pelan.
    const br = Math.sin(t * 1.5 + phase)
    bodyRef.current.scale.set(1 - br * 0.008, 1 + br * 0.012, 1 + br * 0.01)

    // Kepala: goyangan lembut + reaksi.
    const head = headRef.current
    head.rotation.z = THREE.MathUtils.damp(head.rotation.z, tilt + Math.sin(t * 0.65 + phase) * 0.035, 7, dt)
    head.rotation.x = THREE.MathUtils.damp(head.rotation.x, lookUp + Math.sin(t * 0.5 + phase * 1.7) * 0.03, 7, dt)
    head.rotation.y = Math.sin(t * 0.42 + phase) * 0.07

    // Ekor bergoyang; lebih aktif saat di-hover atau diklik.
    const tailAmp = hovered ? 0.14 : 0.08
    tailRef.current.rotation.y = THREE.MathUtils.damp(tailRef.current.rotation.y, Math.sin(t * 1.15 + phase) * tailAmp + tailBoost, 6, dt)
    tailRef.current.rotation.x = Math.sin(t * 0.8 + phase) * 0.03

    // Kuping berkedut sesekali; sedikit terangkat saat di-hover.
    const tw = Math.max(0, Math.sin(t * 0.83 + phase * 2.1) - 0.955) * 14
    twitch.current = THREE.MathUtils.damp(twitch.current, Math.min(tw, 1) + (hovered ? 0.18 : 0), 16, dt)
    earLRef.current.rotation.z = 0.2 - twitch.current * 0.28
    earRRef.current.rotation.z = -0.2 + twitch.current * 0.22

    // Kedip mata.
    const period = 3.7 + breatheOffset
    const cyc = (t + phase) % period
    const close = cyc < 0.16 ? 0.12 : 1
    const targetLid = reacting && el < 0.3 ? 0.5 : close
    blinkLid.current = THREE.MathUtils.damp(blinkLid.current, targetLid, 26, dt)
    eyeLRef.current.scale.y = blinkLid.current
    eyeRRef.current.scale.y = blinkLid.current

    // Pendaran kuningan di bawah kucing saat di-hover.
    const glowTarget = hovered ? 0.42 : 0
    glowMatRef.current.opacity = THREE.MathUtils.damp(glowMatRef.current.opacity, glowTarget, 9, dt)
    glowRef.current.visible = glowMatRef.current.opacity > 0.01
  })

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onHover(kind, true)
    if (document.body.style.cursor !== 'pointer') document.body.style.cursor = 'pointer'
  }
  const onPointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onHover(kind, false)
    if (document.body.style.cursor === 'pointer') document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    reactAt.current = performance.now()
    onReact(kind)
  }

  const headY = headPivotY

  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      {/* Bayangan kontak & pendaran hover (menempel di permukaan meja) */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.011} renderOrder={0}>
        <planeGeometry args={[1.7, 1.6]} />
        <meshBasicMaterial map={dot} color="#000000" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh ref={glowRef} rotation-x={-Math.PI / 2} position-y={0.014} visible={false} renderOrder={1}>
        <planeGeometry args={[2.1, 2.1]} />
        <meshBasicMaterial
          ref={glowMatRef}
          map={dot}
          color="#f3c56d"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Grup yang melompat saat diklik */}
      <group ref={hopRef}>
        <group ref={bodyRef}>
          {/* Pinggul & badan */}
          <mesh geometry={SPHERE} material={mats.fur} scale={hipScale} position={[0, 0.34, -0.1]} />
          <mesh geometry={SPHERE} material={mats.fur} scale={torsoScale} position={[0, slim ? 0.6 : 0.58, -0.02]} rotation-x={0.1} />
          {/* Dada */}
          <mesh
            geometry={SPHERE}
            material={mats.chest}
            scale={slim ? [0.145, 0.25, 0.13] : [0.17, 0.27, 0.15]}
            position={[0, 0.62, slim ? 0.145 : 0.155]}
          />

          {/* Kaki depan: tuxedo putih; siamese krem dengan "sepatu" cokelat */}
          {[-1, 1].map((sx) => (
            <group key={sx} position={[sx * 0.13, 0, 0.17]}>
              <mesh material={mats.leg} position={[0, 0.23, 0]}>
                <capsuleGeometry args={[slim ? 0.066 : 0.074, 0.3, 6, 12]} />
              </mesh>
              <mesh geometry={SPHERE} material={mats.paw} scale={[0.105, 0.07, 0.135]} position={[0, 0.06, 0.075]} />
            </group>
          ))}

          {/* Kaki belakang */}
          {[-1, 1].map((sx) => (
            <mesh key={sx} geometry={SPHERE} material={mats.paw} scale={[0.11, 0.075, 0.17]} position={[sx * 0.27, 0.06, 0.12]} />
          ))}

          {/* Ekor melingkar di atas meja */}
          <group ref={tailRef} position={tailDef.pivot}>
            <mesh geometry={tailGeo} material={mats.tail} />
            {tailTipLocal && <mesh geometry={SPHERE} material={mats.tailTip} scale={[0.07, 0.068, 0.07]} position={tailTipLocal} />}
          </group>

          {/* Kepala */}
          <group ref={headRef} position={[0, headY, 0.05]}>
            <mesh geometry={SPHERE} material={mats.fur} scale={[0.275, 0.24, 0.25]} position={[0, 0.09, 0.02]} />

            {/* Telinga */}
            <group ref={earLRef} position={[-0.155, 0.33, 0.0]}>
              <mesh material={mats.ear} position={[0, 0.11, 0]} rotation-y={Math.PI / 4} scale={[1, 1, 0.82]}>
                <coneGeometry args={[0.115, 0.24, 4]} />
              </mesh>
              <mesh material={mats.earInner} position={[0, 0.095, 0.048]} rotation-y={Math.PI / 4} scale={[1, 1, 0.4]}>
                <coneGeometry args={[0.06, 0.13, 4]} />
              </mesh>
            </group>
            <group ref={earRRef} position={[0.155, 0.33, 0.0]}>
              <mesh material={mats.ear} position={[0, 0.11, 0]} rotation-y={Math.PI / 4} scale={[1, 1, 0.82]}>
                <coneGeometry args={[0.115, 0.24, 4]} />
              </mesh>
              <mesh material={mats.earInner} position={[0, 0.095, 0.048]} rotation-y={Math.PI / 4} scale={[1, 1, 0.4]}>
                <coneGeometry args={[0.06, 0.13, 4]} />
              </mesh>
            </group>

            {/* Topeng siamese (warna seal) di belakang mata */}
            {slim && <mesh geometry={SPHERE} material={mats.muzzle} scale={[0.17, 0.132, 0.028]} position={[0, 0.082, 0.244]} />}
            {/* Belang putih tuxedo di dahi */}
            {!slim && (
              <mesh geometry={SPHERE} material={mats.chest} scale={[0.048, 0.125, 0.032]} position={[0, 0.212, 0.226]} rotation-x={-0.5} />
            )}

            {/* Moncong & hidung */}
            <mesh geometry={SPHERE} material={mats.muzzle} scale={[0.118, 0.082, 0.076]} position={[0, -0.028, 0.246]} />
            <mesh geometry={SPHERE} material={mats.nose} scale={[0.032, 0.024, 0.024]} position={[0, 0.016, 0.312]} />

            {/* Kumis */}
            {[-1, 1].map((sx) =>
              WHISKER_TILTS.map((tilt, i) => (
                <mesh
                  key={`${sx}-${i}`}
                  geometry={WHISKER_GEO}
                  material={mats.whisker}
                  position={[sx * 0.1, -0.024 + (i - 1) * 0.02, 0.29]}
                  rotation={[0, sx * -0.22, sx * (-Math.PI / 2) + tilt * sx]}
                />
              )),
            )}

            {/* Mata besar berkilau */}
            {[-1, 1].map((sx) => (
              <group key={sx} ref={sx < 0 ? eyeLRef : eyeRRef} position={[sx * 0.108, 0.142, eyeZ]}>
                <mesh geometry={SPHERE} material={mats.eyeRim} scale={[0.068, 0.075, 0.042]} />
                <mesh geometry={SPHERE} material={mats.eye} scale={[0.058, 0.064, 0.042]} position={[0, 0, 0.012]} />
                <mesh geometry={SPHERE} material={mats.pupil} scale={[0.024, 0.05, 0.03]} position={[0, 0, 0.034]} />
                <mesh geometry={SPHERE} material={mats.highlight} scale={[0.013, 0.013, 0.012]} position={[sx * 0.018, 0.024, 0.054]} />
              </group>
            ))}
          </group>
        </group>
      </group>

      {/* Area klik tak terlihat (lebih besar dari badan agar mudah ditekan di layar sentuh) */}
      <mesh position={[0.06, 0.72, 0.04]} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
        <boxGeometry args={[1.25, 1.5, 1.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {bubble && (
        // Gelembung digeser sedikit ke arah tengah meja agar tidak terpotong tepi layar/panel.
        <Html position={[kind === 'tuxedo' ? 0.62 : -0.62, 1.6, 0.05]} center zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
          <div key={bubble.id} className="catbubble" data-cat={kind}>
            <span className="catbubble__name">{bubble.name}</span>
            <span>{bubble.text}</span>
          </div>
        </Html>
      )}
    </group>
  )
}

const Cat = memo(CatImpl)

export function Cats() {
  const portrait = useGame((s) => s.viewport.portrait)
  const [hover, setHover] = useState<CatKind | null>(null)
  const [bubble, setBubble] = useState<{ kind: CatKind; bubble: Bubble } | null>(null)
  const timerRef = useRef<number | null>(null)
  const lastLineRef = useRef<Record<CatKind, number>>({ tuxedo: -1, siamese: -1 })
  const dot = useMemo(() => createDotTexture(), [])
  useEffect(() => () => dot.dispose(), [dot])
  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const handleHover = (kind: CatKind, enter: boolean) => {
    setHover((prev) => (enter ? kind : prev === kind ? null : prev))
  }

  const handleReact = (kind: CatKind) => {
    const { lang } = useGame.getState()
    const strings = STRINGS[lang].cats
    const lines = strings.lines[kind]
    let idx = Math.floor(Math.random() * lines.length)
    if (lines.length > 1 && idx === lastLineRef.current[kind]) idx = (idx + 1) % lines.length
    lastLineRef.current[kind] = idx
    sound.meow(kind)
    setBubble({ kind, bubble: { id: Date.now(), name: strings.names[kind], text: lines[idx] } })
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setBubble(null), 4800)
  }

  const spots = catSpots(portrait)
  // Kedua kucing menoleh ke titik di depan-tengah meja (dekat pemain/bacaan).
  const makePose = (kind: CatKind): { x: number; z: number; yaw: number } => {
    const [x, z] = spots[kind]
    return { x, z, yaw: Math.atan2(0 - x, 1.3 - z) }
  }
  const tux = makePose('tuxedo')
  const sia = makePose('siamese')

  return (
    <group>
      <Cat
        kind="tuxedo"
        x={tux.x}
        z={tux.z}
        yaw={tux.yaw}
        hovered={hover === 'tuxedo'}
        bubble={bubble?.kind === 'tuxedo' ? bubble.bubble : null}
        dot={dot}
        onHover={handleHover}
        onReact={handleReact}
      />
      <Cat
        kind="siamese"
        x={sia.x}
        z={sia.z}
        yaw={sia.yaw}
        hovered={hover === 'siamese'}
        bubble={bubble?.kind === 'siamese' ? bubble.bubble : null}
        dot={dot}
        onHover={handleHover}
        onReact={handleReact}
      />
    </group>
  )
}
