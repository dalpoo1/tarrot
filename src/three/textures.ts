import * as THREE from 'three'
import { cardImage, cardText, type TarotCard } from '../data/cards'
import type { Lang } from '../i18n/lang'

/** Tekstur & ornamen prosedural Meja Ramal: motif kawung, kuningan, dan kartu. */

export const BRASS = '#e7b75f'
export const BRASS_LIGHT = '#f8dfa8'
export const BRASS_DEEP = '#a8762b'
export const INDIGO_DEEP = '#0d0822'
export const INDIGO = '#1a1238'

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points = 4, rotation = -Math.PI / 2): void {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outer : inner
    const a = rotation + (i * Math.PI) / points
    const x = cx + Math.cos(a) * rad
    const y = cy + Math.sin(a) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

/** Titik cahaya lembut untuk halo, partikel debu, dan pendaran lilin. */
export function createDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.22, 'rgba(255,255,255,.72)')
  g.addColorStop(0.5, 'rgba(255,255,255,.22)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Punggung kartu: beludru indigo dengan kawung, bulan sabit, dan bintang kuningan. */
export function createCardBackTexture(): THREE.CanvasTexture {
  const W = 512
  const H = 804
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  // Latar beludru
  ctx.save()
  rr(ctx, 0, 0, W, H, 36)
  ctx.clip()
  const bg = ctx.createRadialGradient(W / 2, 330, 30, W / 2, 380, 560)
  bg.addColorStop(0, '#33226f')
  bg.addColorStop(0.45, '#1c1345')
  bg.addColorStop(1, '#0c0720')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Butiran kain halus
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`
    ctx.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2)
  }

  // Bingkai kuningan
  const gold = ctx.createLinearGradient(0, 0, 0, H)
  gold.addColorStop(0, BRASS_LIGHT)
  gold.addColorStop(0.5, BRASS)
  gold.addColorStop(1, BRASS_DEEP)
  rr(ctx, 18, 18, W - 36, H - 36, 28)
  ctx.strokeStyle = gold
  ctx.lineWidth = 4.5
  ctx.stroke()
  rr(ctx, 31, 31, W - 62, H - 62, 20)
  ctx.strokeStyle = 'rgba(231,183,95,.5)'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Bintang sudut
  ctx.fillStyle = gold
  for (const [x, y] of [
    [58, 58],
    [W - 58, 58],
    [58, H - 58],
    [W - 58, H - 58],
  ]) {
    star(ctx, x, y, 11, 3.6)
    ctx.fill()
  }

  const cx = W / 2
  const cy = 402

  // Ornamen atas & bawah: gunungan kecil
  const drawGunungan = (mx: number, my: number, dir: 1 | -1) => {
    ctx.save()
    ctx.translate(mx, my)
    ctx.scale(dir, dir)
    ctx.strokeStyle = gold
    ctx.fillStyle = 'rgba(231,183,95,.22)'
    ctx.lineWidth = 2.4
    star(ctx, 0, 0, 24, 9, 4, -Math.PI / 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-52, 30)
    ctx.quadraticCurveTo(-20, 6, 0, -18)
    ctx.quadraticCurveTo(20, 6, 52, 30)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-34, 40)
    ctx.quadraticCurveTo(-14, 24, 0, 8)
    ctx.quadraticCurveTo(14, 24, 34, 40)
    ctx.stroke()
    ctx.fillStyle = gold
    for (const dx of [-66, 66]) {
      ctx.beginPath()
      ctx.arc(dx, 30, 3.4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  drawGunungan(cx, 118, 1)
  drawGunungan(cx, H - 118, -1)

  // Lingkaran astrolabe
  ctx.strokeStyle = 'rgba(231,183,95,.75)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, 168, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(231,183,95,.35)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(cx, cy, 150, 0, Math.PI * 2)
  ctx.stroke()

  // Guratan derajat
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const long = i % 6 === 0
    const r1 = 168
    const r2 = long ? 186 : 177
    ctx.strokeStyle = long ? 'rgba(231,183,95,.85)' : 'rgba(231,183,95,.45)'
    ctx.lineWidth = long ? 2.4 : 1.4
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
    ctx.stroke()
  }

  // Motif kawung: empat kelopak besar
  ctx.save()
  ctx.shadowColor = 'rgba(231,183,95,.55)'
  ctx.shadowBlur = 16
  ctx.fillStyle = 'rgba(231,183,95,.09)'
  ctx.strokeStyle = gold
  ctx.lineWidth = 3.2
  const petals: Array<[number, number, number, number]> = [
    [70, 0, 88, 34],
    [-70, 0, 88, 34],
    [0, 70, 34, 88],
    [0, -70, 34, 88],
  ]
  for (const [dx, dy, rx, ry] of petals) {
    ctx.beginPath()
    ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()

  // Pusat: bulan sabit & bintang
  ctx.fillStyle = '#150e36'
  ctx.beginPath()
  ctx.arc(cx, cy, 42, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = gold
  ctx.lineWidth = 2.6
  ctx.stroke()
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, 40, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.arc(cx - 4, cy, 23, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#150e36'
  ctx.beginPath()
  ctx.arc(cx + 8, cy - 6, 21, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = gold
  star(ctx, cx + 15, cy + 7, 8, 2.6)
  ctx.fill()

  // Intan kecil di antara kelopak & lingkaran
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const px = cx + Math.cos(a) * 205
    const py = cy + Math.sin(a) * 205
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(a)
    ctx.fillStyle = 'rgba(231,183,95,.8)'
    star(ctx, 0, 0, 7, 2.6)
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** Permukaan meja: beludru indigo dengan tenun kawung dan cahaya lembut di tengah. */
export function createTableTexture(): THREE.CanvasTexture {
  const S = 1024
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!

  const bg = ctx.createRadialGradient(S * 0.5, S * 0.44, 40, S * 0.5, S * 0.5, S * 0.62)
  bg.addColorStop(0, '#2d3273')
  bg.addColorStop(0.36, '#1c2154')
  bg.addColorStop(0.7, '#11153a')
  bg.addColorStop(1, '#080a20')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, S, S)

  // Tenun ceplok kawung diagonal (grid selang-seling), tipis seperti sulaman benang.
  const cell = 104
  const stepY = cell * 0.866
  const rows = Math.ceil(S / stepY) + 2
  const cols = Math.ceil(S / cell) + 2
  for (let r = -1; r < rows; r++) {
    for (let q = -1; q < cols; q++) {
      const cx = q * cell + (r % 2 === 0 ? 0 : cell / 2)
      const cy = r * stepY
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(Math.PI / 4)
      ctx.strokeStyle = 'rgba(196, 202, 255, .085)'
      ctx.lineWidth = 1.6
      ctx.fillStyle = 'rgba(150, 168, 255, .022)'
      const rx = 11
      const ry = 28
      const d = 18
      const petals: Array<[number, number, number, number]> = [
        [-d, 0, rx, ry],
        [d, 0, rx, ry],
        [0, -d, ry, rx],
        [0, d, ry, rx],
      ]
      for (const [px, py, a, b] of petals) {
        ctx.beginPath()
        ctx.ellipse(px, py, a, b, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(240,201,125,.2)'
      ctx.beginPath()
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      // cecek: titik kecil di antara motif
      ctx.fillStyle = 'rgba(240,201,125,.12)'
      ctx.beginPath()
      ctx.arc(cx + cell / 2, cy + stepY * 0.5, 1.9, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Lingkaran konsentris samar di sekitar dek
  const dx = S * 0.5
  const dy = S * (0.5 + 1.35 / 10.6)
  for (const [rad, alpha, lw] of [
    [372, 0.09, 2.5],
    [386, 0.05, 1.5],
    [300, 0.045, 1.5],
    [470, 0.05, 1.5],
  ] as const) {
    ctx.strokeStyle = `rgba(240,201,125,${alpha})`
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.arc(dx, dy, rad, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Butiran beludru
  for (let i = 0; i < 16000; i++) {
    const a = Math.random()
    ctx.fillStyle = a > 0.5 ? `rgba(255,255,255,${Math.random() * 0.028})` : `rgba(0,0,0,${Math.random() * 0.08})`
    ctx.fillRect(Math.random() * S, Math.random() * S, 1.4, 1.4)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/* ------------------------------------------------------------------ */
/* Wajah kartu (dimuat sesuai kebutuhan)                               */
/* ------------------------------------------------------------------ */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Gagal memuat ${src}`))
    img.src = src
  })
}

async function drawCardFace(card: TarotCard, lang: Lang): Promise<HTMLCanvasElement> {
  const text = cardText(card, lang)
  let img: HTMLImageElement | null = null
  try {
    img = await loadImage(cardImage(card.id))
  } catch {
    img = null
  }
  const W = 512
  const H = 804
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  ctx.save()
  rr(ctx, 0, 0, W, H, 36)
  ctx.clip()

  // Kertas gading
  const paper = ctx.createLinearGradient(0, 0, W, H)
  paper.addColorStop(0, '#f8f1df')
  paper.addColorStop(0.55, '#f1e6cd')
  paper.addColorStop(1, '#e7d8b8')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, W, H)

  // Bingkai emas halus
  rr(ctx, 11, 11, W - 22, H - 22, 28)
  ctx.strokeStyle = '#b78a3b'
  ctx.lineWidth = 2.6
  ctx.stroke()

  // Pita atas: nomor / peringkat
  ctx.fillStyle = '#2b1c52'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 30px "Fraunces Variable", Georgia, serif'
  ctx.fillText(card.rank[lang], W / 2, 54)
  ctx.fillStyle = '#c2923f'
  for (const sx of [74, W - 74]) {
    star(ctx, sx, 54, 8, 2.8)
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(183,138,59,.55)'
  ctx.lineWidth = 1.4
  for (const [x1, x2] of [
    [98, 190],
    [W - 190, W - 98],
  ]) {
    ctx.beginPath()
    ctx.moveTo(x1, 54)
    ctx.lineTo(x2, 54)
    ctx.stroke()
  }

  // Bidang gambar
  const ax = 26
  const ay = 86
  const aw = W - 52
  const ah = 618
  ctx.save()
  rr(ctx, ax, ay, aw, ah, 10)
  ctx.clip()
  if (img) {
    // crop cover, sedikit ke atas agar tokoh utama tidak terpotong
    const scale = Math.max(aw / img.width, ah / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    const dx = ax + (aw - dw) / 2
    const dy = ay + (ah - dh) * 0.4
    ctx.drawImage(img, dx, dy, dw, dh)
  } else {
    // Cadangan bila berkas gambar tidak tersedia: bidang indigo dengan bintang kuningan.
    const ph = ctx.createRadialGradient(ax + aw / 2, ay + ah * 0.42, 20, ax + aw / 2, ay + ah / 2, ah * 0.7)
    ph.addColorStop(0, '#3a2a7a')
    ph.addColorStop(0.6, '#1d1548')
    ph.addColorStop(1, '#120d30')
    ctx.fillStyle = ph
    ctx.fillRect(ax, ay, aw, ah)
    ctx.strokeStyle = 'rgba(231,183,95,.55)'
    ctx.lineWidth = 2
    for (const rad of [150, 120]) {
      ctx.beginPath()
      ctx.arc(ax + aw / 2, ay + ah * 0.46, rad, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = '#e7b75f'
    star(ctx, ax + aw / 2, ay + ah * 0.46, 54, 16, 8, 0)
    ctx.fill()
    star(ctx, ax + aw / 2, ay + ah * 0.46, 26, 10, 4, -Math.PI / 2)
    ctx.fill()
  }
  // Sentuhan hangat + vignette tipis
  const vg = ctx.createRadialGradient(ax + aw / 2, ay + ah / 2, ah * 0.25, ax + aw / 2, ay + ah / 2, ah * 0.72)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(20,12,48,.28)')
  ctx.fillStyle = vg
  ctx.fillRect(ax, ay, aw, ah)
  ctx.restore()
  rr(ctx, ax, ay, aw, ah, 10)
  ctx.strokeStyle = '#c2923f'
  ctx.lineWidth = 2.2
  ctx.stroke()

  // Pelat nama
  const px = 26
  const py = 720
  const pw = W - 52
  const ph = 62
  const plate = ctx.createLinearGradient(0, py, 0, py + ph)
  plate.addColorStop(0, '#241850')
  plate.addColorStop(1, '#140d31')
  rr(ctx, px, py, pw, ph, 12)
  ctx.fillStyle = plate
  ctx.fill()
  ctx.strokeStyle = '#d9ad5c'
  ctx.lineWidth = 2
  ctx.stroke()

  let size = 33
  ctx.font = `600 ${size}px "Fraunces Variable", Georgia, serif`
  while (ctx.measureText(text.name).width > pw - 40 && size > 21) {
    size -= 1
    ctx.font = `600 ${size}px "Fraunces Variable", Georgia, serif`
  }
  ctx.fillStyle = '#f6dca3'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text.name, W / 2, py + ph / 2 + 2)

  ctx.restore()
  return c
}

const faceCache = new Map<string, Promise<THREE.CanvasTexture>>()

export function loadCardFaceTexture(card: TarotCard, lang: Lang): Promise<THREE.CanvasTexture> {
  const key = `${lang}:${card.id}`
  const cached = faceCache.get(key)
  if (cached) return cached
  const promise = drawCardFace(card, lang).then((canvas) => {
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    tex.needsUpdate = true
    return tex
  })
  faceCache.set(key, promise)
  return promise
}

/** Kanvas wajah kartu (dipakai juga oleh pembuat gambar bagikan). */
export const cardFaceCanvas = (card: TarotCard, lang: Lang): Promise<HTMLCanvasElement> => drawCardFace(card, lang)

export async function ensureFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return
  try {
    await Promise.all([
      document.fonts.load('600 34px "Fraunces Variable"'),
      document.fonts.load('700 34px "Fraunces Variable"'),
      document.fonts.load('800 34px "Fraunces Variable"'),
      document.fonts.load('500 16px "Plus Jakarta Sans Variable"'),
      document.fonts.load('700 16px "Plus Jakarta Sans Variable"'),
    ])
    await document.fonts.ready
  } catch {
    /* font lokal gagal dimuat: tetap lanjut dengan fallback */
  }
}
