import * as THREE from 'three'
import type { SpreadId } from '../data/game'
import { useGame } from '../store/game'

/** Tata letak 3D Meja Ramal: dek, kipas pilihan, slot spread, dan pose kartu. */

export const CARD_W = 0.7
export const CARD_H = 1.1
export const CARD_T = 0.014

export const DECK_POS = new THREE.Vector3(0, 0, -1.35)
export const DECK_STACK_GAP = 0.0036
export const OFFER_COUNT = 9
export const TABLE_RADIUS = 5.3

const OFFER_STEP = 0.15
const OFFER_RADIUS = 5.6
const OFFER_Z = 2.3

export interface Pose {
  x: number
  y: number
  z: number
  /** Putaran mengelilingi sumbu tegak meja. */
  yaw: number
  /** Kemiringan ke arah kamera saat kartu di-hover. */
  tilt: number
  /** Putaran balik kartu: π = tertutup, 2π = terbuka. */
  flip: number
  /** Putaran isi kartu di bidangnya: π = terbalik. */
  spin: number
  scale: number
}

const fract = (x: number): number => x - Math.floor(x)

export function slotPos(spreadId: SpreadId, slot: number, portrait: boolean): [number, number, number] {
  if (portrait) {
    if (spreadId === 'satu') return [0, 0.052, 0.62]
    if (spreadId === 'tiga') {
      const xs = [-0.95, 0, 0.95]
      const zs = [0.5, 0.68, 0.5]
      return [xs[slot] ?? 0, 0.052, zs[slot] ?? 0.6]
    }
    const back: Array<[number, number]> = [
      [-1.02, 0.22],
      [0, 0.1],
      [1.02, 0.22],
    ]
    const front: Array<[number, number]> = [
      [-0.52, 1.62],
      [0.52, 1.62],
    ]
    const p = slot < 3 ? back[slot] : front[slot - 3]
    return [p[0], 0.052, p[1]]
  }
  if (spreadId === 'satu') return [0, 0.052, 0.62]
  if (spreadId === 'tiga') {
    const xs = [-1.27, 0, 1.27]
    const zs = [0.44, 0.64, 0.44]
    return [xs[slot] ?? 0, 0.052, zs[slot] ?? 0.6]
  }
  const xs = [-2.3, -1.15, 0, 1.15, 2.3]
  const zs = [0.2, 0.52, 0.68, 0.52, 0.2]
  return [xs[slot] ?? 0, 0.052, zs[slot] ?? 0.6]
}

/** Posisi kartu ke-j (0..8) di kipas pilihan. */
export function offerPos(j: number, portrait: boolean): { x: number; z: number; yaw: number } {
  if (portrait) {
    if (j < 5) {
      const k = j - 2
      return { x: k * 0.92, z: 0.82 - 0.03 * k * k, yaw: -k * 0.085 }
    }
    const k = j - 5 - 1.5
    return { x: k * 0.95, z: 2.42 - 0.03 * k * k, yaw: -k * 0.085 }
  }
  const a = (j - 4) * OFFER_STEP
  return {
    x: Math.sin(a) * OFFER_RADIUS,
    z: OFFER_Z - OFFER_RADIUS + Math.cos(a) * OFFER_RADIUS,
    yaw: -a,
  }
}

function resetPose(out: Pose): void {
  out.x = 0
  out.y = 0
  out.z = 0
  out.yaw = 0
  out.tilt = 0
  out.flip = Math.PI
  out.spin = 0
  out.scale = 1
}

function deckPose(id: string, out: Pose, now: number, k: number): void {
  const s = useGame.getState()
  const r1 = fract(Math.sin(k * 12.9898) * 43758.5453)
  const r2 = fract(Math.sin(k * 78.233) * 12543.123)
  out.x = DECK_POS.x + (r1 - 0.5) * 0.004
  out.y = 0.02 + k * DECK_STACK_GAP
  out.z = DECK_POS.z + (r2 - 0.5) * 0.005
  out.yaw = (r1 - 0.5) * 0.006
  out.tilt = 0
  out.flip = Math.PI
  out.spin = 0
  out.scale = 1

  if (s.phase === 'shuffle' && !s.reducedMotion) {
    const p = Math.max(0, (now - s.shuffleEpoch) / 2250)
    if (p < 1.2) {
      const d = k / 77
      const local = Math.min(1, Math.max(0, (p * 1.45 - d * 0.45) / 0.55))
      const arc = Math.sin(Math.PI * local)
      if (arc > 0.001) {
        out.y += arc * (0.72 + 0.6 * r2)
        out.x += Math.sin(local * Math.PI * 2 + k * 0.55) * (0.5 + 0.55 * r1) * arc
        out.z += Math.cos(local * Math.PI * 2 + k * 0.31) * 0.34 * arc
        out.yaw += Math.sin(Math.PI * local) * (k % 2 === 0 ? 0.85 : -0.85)
        out.spin += Math.sin(local * Math.PI * 2) * 0.3
      }
    }
  }
  void id
}

/** Hitung pose kartu saat ini ke dalam `out` (tanpa alokasi). */
export function computePose(id: string, out: Pose): void {
  const s = useGame.getState()
  const now = performance.now()
  const portrait = s.viewport.portrait
  resetPose(out)

  // 1. Kartu yang sudah dipilih: menuju slot spread.
  const pIdx = s.picked.findIndex((p) => p.cardId === id)
  if (pIdx >= 0) {
    const pick = s.picked[pIdx]
    const pos = slotPos(s.spreadId, pIdx, portrait)
    out.x = pos[0]
    out.y = pos[1] + pIdx * 0.002
    out.z = pos[2]
    const revealed = pIdx < s.revealed
    out.flip = revealed ? Math.PI * 2 : Math.PI
    out.spin = revealed && pick.reversed ? Math.PI : 0
    return
  }

  // 2. Kartu yang sedang ditawarkan di kipas pilihan.
  const oIdx = s.offer.indexOf(id)
  if (oIdx >= 0) {
    if (now < s.offerEpoch + oIdx * (s.reducedMotion ? 0 : 55)) {
      const k = Math.max(0, s.deckOrder.indexOf(id))
      deckPose(id, out, now, k)
      return
    }
    const p = offerPos(oIdx, portrait)
    out.x = p.x
    out.y = 0.075 + Math.sin(now * 0.0011 + oIdx * 0.9) * 0.008
    out.z = p.z
    out.yaw = p.yaw
    if (s.hoveredId === id) {
      out.y += 0.26
      out.z += 0.08
      out.tilt = 0.24
      out.scale = 1.04
    }
    return
  }

  // 3. Sisanya berada di tumpukan dek.
  const k = s.deckOrder.indexOf(id)
  deckPose(id, out, now, Math.max(0, k))
}
