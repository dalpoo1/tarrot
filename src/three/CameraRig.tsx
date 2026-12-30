import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { pickCountOf } from '../data/game'
import { useGame, type Phase } from '../store/game'
import { slotPos } from './layout'

export const CAMERA_FOV = 38
const HALF_TAN = Math.tan((CAMERA_FOV * Math.PI) / 360)

type Spec = { pos: [number, number, number]; target: [number, number, number] }

const BASE: Record<Exclude<Phase, 'loading'>, Spec> = {
  menu: { pos: [0, 5.9, 7.75], target: [0, 0.1, 0.2] },
  shuffle: { pos: [0, 5.05, 6.75], target: [0, 0.5, -0.85] },
  pick: { pos: [0, 6.05, 8.05], target: [0, 0.05, 0.55] },
  reveal: { pos: [0, 4.55, 5.7], target: [0, 0.08, 0.72] },
  reading: { pos: [0, 4.45, 5.6], target: [0, 0.08, 0.72] },
}

const fitScale = (baseDist: number, aspect: number, needW: number): number => {
  const visW = 2 * baseDist * HALF_TAN * aspect
  return Math.max(1, needW / visW)
}

/** Jarak kamera agar lebar dunia `needW` mengisi lebar layar. */
const distForWidth = (needW: number, aspect: number): number => needW / (2 * HALF_TAN * aspect)
const visHeight = (dist: number): number => 2 * dist * HALF_TAN

/**
 * Kamera sinematik: satu pose per fase, menyesuaikan diri dengan rasio layar,
 * menggeser komposisi saat panel bacaan terbuka, dan menyorot kartu yang dipilih.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const inited = useRef(false)

  const desiredPos = useRef(new THREE.Vector3(0, 5.9, 7.75))
  const desiredTarget = useRef(new THREE.Vector3(0, 0.1, 0.2))
  const currentLook = useRef(new THREE.Vector3(0, 0.1, 0.2))
  const dir = useRef(new THREE.Vector3())
  const offsetKey = useRef('')

  useFrame((state, delta) => {
    const s = useGame.getState()
    const dt = Math.min(delta, 0.05)
    const phase: Exclude<Phase, 'loading'> = s.phase === 'loading' ? 'menu' : s.phase
    const spec = BASE[phase]
    const aspect = size.width / Math.max(1, size.height)
    const portrait = aspect < 0.82
    const panelFrac = Math.min(480, size.width * 0.42) / Math.max(1, size.width)

    const dPos = desiredPos.current
    const dTarget = desiredTarget.current
    const d = dir.current

    dTarget.set(spec.target[0], spec.target[1], spec.target[2])
    d.set(spec.pos[0] - spec.target[0], spec.pos[1] - spec.target[1], spec.pos[2] - spec.target[2])
    const baseDist = d.length()
    d.normalize()
    let dist = baseDist

    if (phase === 'menu') {
      if (portrait) {
        // Ponsel: dek & lingkaran astrolabe tampil di pita atas, di atas lembar formulir.
        dist = distForWidth(3.4, aspect)
        dTarget.set(0, 0.1, -1.35 + 0.42 * visHeight(dist))
      } else {
        // Desktop: adegan dipusatkan di area di kanan panel formulir (lihat view offset di bawah),
        // cukup lebar untuk memuat dek, lingkaran astrolabe, kedua kucing, dan lilin.
        const panelW = Math.min(540, size.width * 0.45)
        const visibleFrac = Math.max(0.32, (size.width - panelW) / size.width)
        dist = 8.5 / (2 * HALF_TAN * aspect * visibleFrac)
        dTarget.set(0, 0.06, -0.35)
      }
    } else if (phase === 'shuffle') {
      if (portrait) {
        dist = distForWidth(3.0, aspect)
        dTarget.set(0, 0.4, -1.15 + 0.04 * visHeight(dist))
      }
    } else if (phase === 'pick') {
      if (portrait) {
        dist = distForWidth(4.75, aspect)
        dTarget.set(0, 0.05, 0.75)
      } else {
        dist *= fitScale(baseDist, aspect, 7.0)
      }
    } else if (phase === 'reveal') {
      const count = pickCountOf(s.spreadId)
      if (portrait) {
        const need = count === 1 ? 3.2 : count === 3 ? 4.1 : 5.0
        dist = Math.max(6.0, distForWidth(need, aspect))
        // Sedikit ke atas agar kartu tidak tertutup HUD di bagian bawah.
        dTarget.set(0, 0.08, 0.58 + 0.07 * visHeight(dist))
      } else {
        // 3 kartu sedikit dilebarkan agar kedua kucing di sisi meja ikut terlihat.
        const need = count === 1 ? 4.0 : count === 3 ? 6.25 : 7.0
        dist = Math.max(4.0, distForWidth(need, aspect))
      }
    } else {
      // phase === 'reading'
      const count = pickCountOf(s.spreadId)
      const focus = s.focusedSlot
      // Panel bawah di ponsel menutupi ~59% tinggi layar; lembar desktop ~480px di kanan.
      const upShift = (d: number) => 0.396 * visHeight(d)
      if (focus !== null && focus < s.picked.length) {
        const sp = slotPos(s.spreadId, focus, portrait)
        dTarget.set(sp[0], 0.02, sp[2])
        if (portrait) {
          dist = Math.max(6.4, distForWidth(2.4, aspect))
          dTarget.z += upShift(dist)
        } else {
          // Sorotan dekat: kamera tepat di atas kartu, tanpa kemiringan perspektif.
          dist = Math.max(3.3, distForWidth(2.0 / Math.max(0.3, 0.5 - panelFrac * 0.5), aspect))
        }
      } else if (portrait) {
        const need = count === 1 ? 3.4 : count === 3 ? 4.0 : 4.95
        dist = Math.max(6.4, distForWidth(need, aspect))
        dTarget.set(0, 0.06, 0.58 + upShift(dist))
      } else {
        // Desktop: spread di tengah sumbu kamera; panel kanan dikompensasi lewat view offset
        // (kamera bergeser lensa, bukan memiring, sehingga kartu tampak tegak lurus).
        // Untuk 3 & 5 kartu, lebar pandang mencakup kedua kucing di sisi meja.
        const span = count === 1 ? 0.7 : count === 5 ? 5.3 : 3.24
        const visibleNeed = count === 1 ? span + 1.05 : Math.max(span + 1.05, 5.6)
        const neededFull = visibleNeed / Math.max(0.4, 1 - panelFrac)
        dist = Math.max(4.3, distForWidth(neededFull, aspect))
        dTarget.set(0, 0.06, 0.62)
      }
    }

    dPos.copy(dTarget).addScaledVector(d, dist)

    // View offset (desktop):
    // - reading: panel bacaan di kanan → adegan dipusatkan di area kiri yang terlihat.
    // - menu: panel formulir di kiri → adegan dipusatkan di area kanan yang terlihat.
    let wantOffset = ''
    if (!portrait && phase === 'reading') {
      const panelW = Math.min(480, size.width * 0.42)
      wantOffset = `${size.width}x${size.height}:R:${panelW}`
      if (offsetKey.current !== wantOffset) {
        offsetKey.current = wantOffset
        camera.setViewOffset(size.width + panelW, size.height, panelW, 0, size.width, size.height)
      }
    } else if (!portrait && phase === 'menu') {
      const panelW = Math.min(540, size.width * 0.45)
      wantOffset = `${size.width}x${size.height}:L:${panelW}`
      if (offsetKey.current !== wantOffset) {
        offsetKey.current = wantOffset
        camera.setViewOffset(size.width + panelW, size.height, 0, 0, size.width, size.height)
      }
    } else if (offsetKey.current !== '') {
      offsetKey.current = ''
      camera.clearViewOffset()
    }

    // Paralaks pointer halus saat di menu atau memilih kartu.
    if (!s.reducedMotion && (phase === 'menu' || phase === 'pick')) {
      dPos.x += state.pointer.x * 0.16
      dPos.y += state.pointer.y * 0.07
    }

    if (!inited.current || s.reducedMotion) {
      inited.current = true
      camera.position.copy(dPos)
      currentLook.current.copy(dTarget)
    } else {
      const k = 3.6
      camera.position.x = THREE.MathUtils.damp(camera.position.x, dPos.x, k, dt)
      camera.position.y = THREE.MathUtils.damp(camera.position.y, dPos.y, k, dt)
      camera.position.z = THREE.MathUtils.damp(camera.position.z, dPos.z, k, dt)
      const lk = 4.2
      currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, dTarget.x, lk, dt)
      currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, dTarget.y, lk, dt)
      currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, dTarget.z, lk, dt)
    }
    camera.lookAt(currentLook.current)
  })

  return null
}
