import { cardText } from '../data/cards'
import { spread, toneById } from '../data/game'
import { STRINGS } from '../i18n/strings'
import { encodeReading } from './link'
import { mulberry32 } from './rng'
import type { CardPick, Reading } from './reading'
import { cardFaceCanvas } from '../three/textures'

/**
 * Kartu bagikan Meja Ramal (Canvas 2D).
 * - Dua format: Story 9:16 (1080×1920, area aman UI Instagram) & Feed 4:5 (1080×1350).
 * - Headline AI jadi hero (fallback: verdict offline), palet mengikuti persona (tone.accent).
 * - Semua tata letak dihitung dari tinggi teks nyata; kartu mengecil otomatis bila ruang sempit.
 */

export type ShareFormat = 'story' | 'feed'
export interface ShareAiContent {
  headline?: string
  verdict?: string
}
export interface ShareOptions {
  format?: ShareFormat
  ai?: ShareAiContent | null
}

export const SHARE_SIZES: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  feed: { w: 1080, h: 1350 },
}

const CREAM = '#f7eedb'
const INK = '#170e30'
const DIM = 'rgba(247,238,219,.74)'
const FAINT = 'rgba(247,238,219,.54)'
const PANDAN = '#8fd6b8'
const CABAI = '#f08b6d'
const FR = '"Fraunces Variable", Georgia, serif'
const PJS = '"Plus Jakarta Sans Variable", system-ui, sans-serif'

const BRAND_CRESCENT = 'M21 4.6A15.6 15.6 0 1 0 35.4 21 12.2 12.2 0 1 1 21 4.6Z'
const BRAND_STAR = 'M29.5 6.2c.5 3 1.5 4 4.5 4.5-3 .5-4 1.5-4.5 4.5-.5-3-1.5-4-4.5-4.5 3-.5 4-1.5 4.5-4.5Z'

/* ------------------------------------------------------------------ */
/* Util kanvas                                                         */
/* ------------------------------------------------------------------ */

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const num = Number.parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r},${g},${b},${alpha})`
}

function cornerRadius(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test
    } else {
      lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  return lines
}

interface FitOptions {
  weight: number
  size: number
  minSize: number
  maxWidth: number
  maxLines: number
  family?: string
  italic?: boolean
}

/** Menggambar teks terbungkus; mengecilkan ukuran font sampai muat dalam `maxLines`. */
function fitParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  opts: FitOptions,
): { lines: string[]; size: number } {
  const family = opts.family ?? FR
  const style = opts.italic ? 'italic ' : ''
  let size = opts.size
  let lines: string[] = []
  for (;;) {
    ctx.font = `${style}${opts.weight} ${size}px ${family}`
    lines = wrapLines(ctx, text, opts.maxWidth)
    if (lines.length <= opts.maxLines || size <= opts.minSize) break
    size -= 2
  }
  if (lines.length > opts.maxLines) {
    lines = lines.slice(0, opts.maxLines)
    let last = lines[opts.maxLines - 1]
    while (last.length > 4 && ctx.measureText(`${last}…`).width > opts.maxWidth) last = last.slice(0, -1)
    lines[opts.maxLines - 1] = `${last.replace(/[\s,.;:]+$/, '')}…`
  }
  return { lines, size }
}

function fitSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  minSize: number,
  family: string,
  maxWidth: number,
): number {
  let s = size
  while (s > minSize) {
    ctx.font = `${weight} ${s}px ${family}`
    if (ctx.measureText(text).width <= maxWidth) break
    s -= 1
  }
  return s
}

/** Lebar teks dengan jarak antarhuruf tetap. */
function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  let w = 0
  for (const ch of text) w += ctx.measureText(ch).width + tracking
  return Math.max(0, w - tracking)
}

/** Gaya "small caps" tanpa font khusus: kapital + jarak huruf renggang. */
function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right',
): void {
  const total = trackedWidth(ctx, text, tracking)
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  const prev = ctx.textAlign
  ctx.textAlign = 'left'
  for (const ch of text) {
    ctx.fillText(ch, cx, y)
    cx += ctx.measureText(ch).width + tracking
  }
  ctx.textAlign = prev
}

function lineHeightFor(size: number, factor: number): number {
  return Math.round(size * factor)
}

/** Baseline baris ke-i dari tepi atas blok teks (ascent ±0.8em). */
function baselineAt(top: number, size: number, lineH: number, i: number): number {
  return top + (lineH - size) / 2 + size * 0.8 + i * lineH
}

/* ------------------------------------------------------------------ */
/* Elemen dekoratif                                                    */
/* ------------------------------------------------------------------ */

function drawKawung(ctx: CanvasRenderingContext2D, W: number, H: number, color: string): void {
  const cell = 132
  ctx.save()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = color
  for (let r = -1; r * cell * 0.866 < H + cell; r++) {
    for (let q = -1; q * cell < W + cell; q++) {
      const cx = q * cell + (r % 2 === 0 ? 0 : cell / 2)
      const cy = r * cell * 0.866
      const petals: Array<[number, number, number, number]> = [
        [cx - 24, cy, 15, 38],
        [cx + 24, cy, 15, 38],
        [cx, cy - 24, 38, 15],
        [cx, cy + 24, 38, 15],
      ]
      for (const [px, py, a, b] of petals) {
        ctx.beginPath()
        ctx.ellipse(px, py, a, b, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

/** Butiran film halus & deterministik (mengikuti seed bacaan). */
function drawGrain(ctx: CanvasRenderingContext2D, W: number, H: number, seed: number): void {
  const size = 140
  const tile = document.createElement('canvas')
  tile.width = size
  tile.height = size
  const tctx = tile.getContext('2d')
  if (!tctx) return
  const img = tctx.createImageData(size, size)
  const rnd = mulberry32((seed ^ 0x9e3779b9) >>> 0)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rnd() < 0.5 ? 255 : 0
    img.data[i] = v
    img.data[i + 1] = v
    img.data[i + 2] = v
    img.data[i + 3] = Math.floor(rnd() * 20)
  }
  tctx.putImageData(img, 0, 0)
  ctx.save()
  ctx.fillStyle = ctx.createPattern(tile, 'repeat') ?? 'rgba(0,0,0,0)'
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

function drawBrandMark(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  ctx.fill(new Path2D(BRAND_CRESCENT))
  ctx.fill(new Path2D(BRAND_STAR))
  ctx.beginPath()
  ctx.arc(21.5, 27.5, 1.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number): void {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? outer : inner
    const a = -Math.PI / 2 + (i * Math.PI) / 4
    const x = cx + Math.cos(a) * rad
    const y = cy + Math.sin(a) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

/* ------------------------------------------------------------------ */
/* Tata letak kartu kartu                                              */
/* ------------------------------------------------------------------ */

interface CardRowMetrics {
  cw: number
  ch: number
  topPad: number
  maxDrop: number
  blockH: number
}

const CARD_CANDIDATES: Record<ShareFormat, Record<number, number[]>> = {
  story: { 1: [280, 260, 236], 3: [236, 220, 200, 180], 5: [170, 158, 144, 130] },
  feed: { 1: [220, 200, 180], 3: [186, 172, 156, 140], 5: [136, 126, 116, 104] },
}

const CARD_GAPS: Record<ShareFormat, Record<number, number>> = {
  story: { 1: 0, 3: 26, 5: 15 },
  feed: { 1: 0, 3: 22, 5: 11 },
}

/** Rotasi kipas (derajat): kartu tengah tegak, sisi luar miring lembut. */
function fanAngles(n: number): number[] {
  if (n <= 1) return [0]
  if (n === 2) return [-4, 4]
  const max = n === 3 ? 5 : 7
  return Array.from({ length: n }, (_, i) => -max + (2 * max * i) / (n - 1))
}

function fanDrops(n: number, cw: number): number[] {
  if (n <= 1) return [0]
  if (n === 2) return [Math.round(cw * 0.05), Math.round(cw * 0.05)]
  return Array.from({ length: n }, (_, i) => {
    const t = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2)
    return Math.round(cw * (n === 3 ? 0.05 : 0.12) * t)
  })
}

function cardRowMetrics(format: ShareFormat, n: number, cw: number, labelGap: number, labelsH: number): CardRowMetrics {
  const ch = Math.round((cw * 804) / 512)
  const angles = fanAngles(n).map((deg) => (deg * Math.PI) / 180)
  const topPad = Math.ceil(
    Math.max(...angles.map((a) => (cw / 2) * Math.sin(Math.abs(a)) + (ch / 2) * (1 - Math.cos(a)))),
  )
  const maxDrop = Math.max(...fanDrops(n, cw))
  // ch + 2×topPad: ruang untuk sudut kartu yang terangkat karena rotasi (atas & bawah).
  const blockH = topPad + ch + maxDrop + topPad + labelGap + labelsH
  void format
  return { cw, ch, topPad, maxDrop, blockH }
}

/* ------------------------------------------------------------------ */
/* Kanvas gambar bagikan                                               */
/* ------------------------------------------------------------------ */

export async function renderShareCanvas(reading: Reading, opts: ShareOptions = {}): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await Promise.all([
        document.fonts.ready,
        document.fonts.load(`700 80px ${FR}`),
        document.fonts.load(`600 60px ${FR}`),
        document.fonts.load(`italic 600 40px ${FR}`),
        document.fonts.load(`700 24px ${PJS}`),
        document.fonts.load(`600 24px ${PJS}`),
      ])
    } catch {
      /* abaikan */
    }
  }

  const format: ShareFormat = opts.format === 'feed' ? 'feed' : 'story'
  const story = format === 'story'
  const { w: W, h: H } = SHARE_SIZES[format]
  const lang = reading.lang
  const S = STRINGS[lang].share
  const spreadInfo = spread(reading.spreadId, lang)
  const tone = toneById(reading.tone, lang)
  const acc = tone.accent
  const special = Boolean(tone.special)
  const n = reading.cards.length
  const seed = reading.seed >>> 0

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  /* ---------- Latar ---------- */
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, special ? '#221650' : '#1e1554')
  bg.addColorStop(0.5, '#120c33')
  bg.addColorStop(1, '#070514')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W / 2, H * 0.26, 30, W / 2, H * 0.3, W * 0.95)
  glow.addColorStop(0, hexToRgba(acc.b, special ? 0.3 : 0.24))
  glow.addColorStop(0.52, hexToRgba(acc.a, 0.08))
  glow.addColorStop(1, hexToRgba(acc.a, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  const glow2 = ctx.createRadialGradient(W * 0.1, H * 0.78, 10, W * 0.1, H * 0.78, W * 0.72)
  glow2.addColorStop(0, hexToRgba(acc.a, special ? 0.2 : 0.13))
  glow2.addColorStop(1, hexToRgba(acc.a, 0))
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, W, H)

  drawKawung(ctx, W, H, special ? hexToRgba(acc.b, 0.07) : 'rgba(231,183,95,0.055)')

  const fade = ctx.createLinearGradient(0, H - 420, 0, H)
  fade.addColorStop(0, 'rgba(6,4,18,0)')
  fade.addColorStop(1, 'rgba(6,4,18,0.7)')
  ctx.fillStyle = fade
  ctx.fillRect(0, H - 420, W, 420)

  drawGrain(ctx, W, H, seed)

  /* ---------- Bingkai ---------- */
  const inset = story ? 34 : 30
  const frameGrad = ctx.createLinearGradient(0, 0, W, H)
  frameGrad.addColorStop(0, hexToRgba(acc.a, 0.85))
  frameGrad.addColorStop(0.5, 'rgba(231,183,95,0.72)')
  frameGrad.addColorStop(1, hexToRgba(acc.b, 0.85))
  ctx.lineWidth = special ? 3.4 : 2.6
  ctx.strokeStyle = frameGrad
  cornerRadius(ctx, inset, inset, W - inset * 2, H - inset * 2, 42)
  ctx.stroke()
  ctx.lineWidth = 1.3
  ctx.strokeStyle = 'rgba(247,238,219,0.12)'
  cornerRadius(ctx, inset + 14, inset + 14, W - (inset + 14) * 2, H - (inset + 14) * 2, 30)
  ctx.stroke()
  ctx.fillStyle = special ? acc.a : 'rgba(231,183,95,0.92)'
  for (const [sx, sy] of [
    [inset + 36, inset + 36],
    [W - inset - 36, inset + 36],
    [inset + 36, H - inset - 36],
    [W - inset - 36, H - inset - 36],
  ]) {
    drawStar(ctx, sx, sy, 8.5, 2.6)
    ctx.fill()
  }

  const M = story ? 86 : 78
  const CW = W - M * 2

  /* ---------- Kepala: merek + chip persona + tanggal ---------- */
  const headY = story ? 244 : 90
  drawBrandMark(ctx, M - 3, headY - 30, 1.16, 'rgba(231,183,95,0.96)')
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `700 38px ${FR}`
  ctx.fillStyle = CREAM
  ctx.fillText('Meja Ramal', M + 50, headY + 4)

  // Chip persona (rata kanan)
  ctx.font = `700 20px ${PJS}`
  const chipLabel = tone.label
  const chipTextW = ctx.measureText(chipLabel).width
  const chipH = 44
  const chipW = 20 + 15 + 8 + chipTextW + 18
  const chipX = W - M - chipW
  const chipY = headY - 32
  if (special) {
    const cg = ctx.createLinearGradient(chipX, chipY, chipX + chipW, chipY + chipH)
    cg.addColorStop(0, acc.a)
    cg.addColorStop(1, acc.b)
    ctx.fillStyle = cg
    cornerRadius(ctx, chipX, chipY, chipW, chipH, chipH / 2)
    ctx.fill()
    ctx.fillStyle = INK
  } else {
    ctx.fillStyle = hexToRgba(acc.a, 0.14)
    ctx.strokeStyle = hexToRgba(acc.a, 0.66)
    ctx.lineWidth = 1.6
    cornerRadius(ctx, chipX, chipY, chipW, chipH, chipH / 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = CREAM
  }
  ctx.fillStyle = special ? INK : CREAM
  ctx.textAlign = 'left'
  drawStar(ctx, chipX + 26, chipY + chipH / 2, 7.5, 2.3)
  ctx.fill()
  ctx.font = `700 20px ${PJS}`
  ctx.fillText(chipLabel, chipX + 42, chipY + chipH / 2 + 7)

  // Baris kedua: jenis spread · tanggal
  const dateStr = new Intl.DateTimeFormat(S.dateLocale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(reading.createdAt || Date.now()),
  )
  ctx.textAlign = 'right'
  ctx.font = `600 18px ${PJS}`
  ctx.fillStyle = FAINT
  ctx.fillText(`${spreadInfo.name} · ${dateStr}`, W - M, headY + 42)

  /* ---------- Konten (diukur dulu, lalu ditempatkan) ---------- */
  const headerBottom = headY + (story ? 60 : 48)
  const zoneTop = headerBottom + (story ? 58 : 22)

  const footerBaseline = story ? 1674 : 1258
  const pillH = story ? 92 : 78
  const pillBottom = footerBaseline - (story ? 56 : 44)
  const pillTop = pillBottom - pillH
  const zoneBottom = pillTop - (story ? 34 : 20)

  // 1) Pertanyaan
  const eyebrowSize = story ? 18 : 16
  const eyebrowH = Math.round(eyebrowSize * 1.3)
  const qGap = story ? 12 : 8
  const qFit = fitParagraph(ctx, `\u201C${reading.question}\u201D`, {
    weight: 600,
    size: story ? 40 : 34,
    minSize: story ? 28 : 24,
    maxWidth: CW - 48,
    maxLines: 2,
    family: FR,
    italic: true,
  })
  const qLineH = lineHeightFor(qFit.size, 1.36)
  const qTextH = qFit.lines.length * qLineH
  const hQuestion = eyebrowH + qGap + qTextH

  // 2) Hero: headline AI (atau verdict offline)
  const aiHeadline = (opts.ai?.headline ?? '').replace(/\s+/g, ' ').trim()
  const aiVerdict = (opts.ai?.verdict ?? '').replace(/\s+/g, ' ').trim()
  const hasHeadline = aiHeadline.length > 0
  const heroText = hasHeadline ? aiHeadline : reading.verdict
  const heroFit = fitParagraph(ctx, heroText, {
    weight: 760,
    size: hasHeadline ? (story ? 94 : 76) : story ? 68 : 56,
    minSize: hasHeadline ? (story ? 60 : 50) : story ? 48 : 40,
    maxWidth: CW - (story ? 12 : 0),
    maxLines: story ? 4 : 3,
    family: FR,
  })
  const heroLineH = lineHeightFor(heroFit.size, 1.12)
  const hHero = heroFit.lines.length * heroLineH

  // 3) Verdict pendukung (hanya saat headline AI ada)
  const subFit =
    hasHeadline && aiVerdict
      ? fitParagraph(ctx, aiVerdict, {
          weight: 500,
          size: story ? 26 : 22,
          minSize: 19,
          maxWidth: CW - 60,
          maxLines: 2,
          family: PJS,
        })
      : null
  const subLineH = subFit ? lineHeightFor(subFit.size, 1.42) : 0
  const hSub = subFit ? subFit.lines.length * subLineH : 0

  // 4) Kartu + label
  const gapQ = story ? 34 : 16
  const gapHeroSub = story ? 22 : 12
  const gapSubCards = story ? 46 : 22
  const labelGap = story ? 38 : 22

  const labelSizes = (() => {
    if (n >= 5) {
      return story
        ? { pos: 15, posMin: 10, name: 20, nameMin: 12, ori: 15, oriMin: 11 }
        : { pos: 12, posMin: 9, name: 16, nameMin: 11, ori: 12, oriMin: 10 }
    }
    return story
      ? { pos: 18, posMin: 12, name: 26, nameMin: 14, ori: 17, oriMin: 12 }
      : { pos: 15, posMin: 11, name: 21, nameMin: 13, ori: 14, oriMin: 11 }
  })()
  const posLineH = lineHeightFor(labelSizes.pos, 1.3)
  const nameLineH = lineHeightFor(labelSizes.name, 1.26)
  const oriLineH = lineHeightFor(labelSizes.ori, 1.3)
  const labelsH = posLineH + 5 + nameLineH + 3 + oriLineH

  let cw = 0
  let metrics: CardRowMetrics | null = null
  for (const candidate of CARD_CANDIDATES[format][n] ?? CARD_CANDIDATES[format][3]) {
    const m = cardRowMetrics(format, n, candidate, labelGap, labelsH)
    const total =
      hQuestion +
      gapQ +
      hHero +
      (subFit ? gapHeroSub + hSub : 0) +
      gapSubCards +
      m.blockH
    if (total <= zoneBottom - zoneTop) {
      cw = candidate
      metrics = m
      break
    }
    cw = candidate
    metrics = m
  }
  if (!metrics) metrics = cardRowMetrics(format, n, CARD_CANDIDATES[format][n]?.[0] ?? 180, labelGap, labelsH)

  const contentH =
    hQuestion +
    gapQ +
    hHero +
    (subFit ? gapHeroSub + hSub : 0) +
    gapSubCards +
    metrics.blockH
  const leftover = Math.max(0, zoneBottom - zoneTop - contentH)
  let cy = zoneTop + Math.min(leftover * 0.32, story ? 110 : 20)

  /* ---------- Busur lengkung di belakang hero ---------- */
  const heroTop = cy + hQuestion + gapQ
  const heroBottom = heroTop + hHero + (subFit ? gapHeroSub + hSub : 0)
  {
    const ax0 = M - 18
    const ax1 = W - M + 18
    const ayTop = heroTop - (story ? 40 : 22)
    const ayBottom = heroBottom + (story ? 30 : 18)
    const aw = ax1 - ax0
    const ah = ayBottom - ayTop
    const r = Math.min(aw / 2, ah * 0.62)
    if (ah > 80) {
      const ag = ctx.createLinearGradient(ax0, 0, ax1, 0)
      ag.addColorStop(0, hexToRgba(acc.a, 0))
      ag.addColorStop(0.22, hexToRgba(acc.a, special ? 0.44 : 0.3))
      ag.addColorStop(0.78, hexToRgba(acc.b, special ? 0.44 : 0.3))
      ag.addColorStop(1, hexToRgba(acc.b, 0))
      ctx.save()
      ctx.strokeStyle = ag
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(ax0, ayBottom)
      ctx.lineTo(ax0, ayTop + r)
      ctx.arc(W / 2, ayTop + r, r, Math.PI, 0, false)
      ctx.lineTo(ax1, ayBottom)
      ctx.stroke()
      ctx.restore()
    }
  }

  /* ---------- Pertanyaan ---------- */
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `700 ${eyebrowSize}px ${PJS}`
  ctx.fillStyle = acc.a
  drawTracked(ctx, S.question.toUpperCase(), W / 2, cy + eyebrowSize * 0.9, eyebrowSize * 0.2, 'center')
  cy += eyebrowH + qGap
  ctx.font = `italic 600 ${qFit.size}px ${FR}`
  ctx.fillStyle = DIM
  qFit.lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, baselineAt(cy, qFit.size, qLineH, i))
  })
  cy += qTextH + gapQ

  /* ---------- Hero: headline ---------- */
  const heroGrad = ctx.createLinearGradient(M, 0, W - M, 0)
  heroGrad.addColorStop(0, acc.a)
  heroGrad.addColorStop(1, acc.b)
  ctx.font = `760 ${heroFit.size}px ${FR}`
  ctx.textAlign = 'center'
  const lastIdx = heroFit.lines.length - 1
  heroFit.lines.forEach((line, i) => {
    const y = baselineAt(heroTop, heroFit.size, heroLineH, i)
    if (i !== lastIdx) {
      ctx.fillStyle = CREAM
      ctx.fillText(line, W / 2, y)
      return
    }
    if (special) {
      // Menu Gen Z: baris terakhir diberi "stabilo" gradien seperti stiker.
      const lw = ctx.measureText(line).width
      const padX = heroFit.size * 0.2
      const top = heroTop + i * heroLineH + heroLineH * 0.02
      ctx.save()
      ctx.translate(W / 2, top + heroLineH * 0.5)
      ctx.rotate(-0.014)
      const bh = heroFit.size * 1.02
      cornerRadius(ctx, -lw / 2 - padX, -bh / 2, lw + padX * 2, bh, bh * 0.22)
      ctx.fillStyle = heroGrad
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = INK
      ctx.fillText(line, W / 2, y)
    } else {
      ctx.fillStyle = heroGrad
      ctx.fillText(line, W / 2, y)
    }
  })
  cy = heroTop + hHero

  /* ---------- Verdict pendukung ---------- */
  if (subFit) {
    cy += gapHeroSub
    ctx.font = `500 ${subFit.size}px ${PJS}`
    ctx.fillStyle = DIM
    subFit.lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, baselineAt(cy, subFit.size, subLineH, i))
    })
    cy += hSub
  }

  /* ---------- Kartu (kipas) ---------- */
  cy += gapSubCards
  const cardsTop = cy
  const { ch, topPad, maxDrop } = metrics
  const gap = CARD_GAPS[format][n] ?? CARD_GAPS[format][3]
  const totalW = n * cw + (n - 1) * gap
  const x0 = (W - totalW) / 2
  const angles = fanAngles(n)
  const drops = fanDrops(n, cw)

  const faces = await Promise.all(reading.cards.map((c) => cardFaceCanvas(c.card, lang)))
  const radius = Math.max(10, cw * 0.06)

  reading.cards.forEach((c, i) => {
    const cx = x0 + i * (cw + gap) + cw / 2
    const centerY = cardsTop + topPad + ch / 2 + drops[i]
    ctx.save()
    ctx.translate(cx + cw * 0.02, centerY + ch * 0.04)
    ctx.rotate((angles[i] * Math.PI) / 180)
    ctx.fillStyle = 'rgba(0,0,0,0.42)'
    ctx.filter = `blur(${story ? 22 : 16}px)`
    cornerRadius(ctx, -cw / 2, -ch / 2, cw, ch, radius)
    ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.translate(cx, centerY)
    ctx.rotate((angles[i] * Math.PI) / 180)
    // Badan kartu gelap dulu (agar sudut membulat rapi sebelum gambar ditempel)
    cornerRadius(ctx, -cw / 2, -ch / 2, cw, ch, radius)
    ctx.fillStyle = '#0b0820'
    ctx.fill()
    ctx.save()
    ctx.clip()
    if (c.reversed) ctx.rotate(Math.PI)
    ctx.drawImage(faces[i], -cw / 2, -ch / 2, cw, ch)
    ctx.restore()
    cornerRadius(ctx, -cw / 2, -ch / 2, cw, ch, radius)
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.restore()
  })

  // Label di bawah tiap kolom (tidak ikut miring)
  const labelsTop = cardsTop + topPad + ch + maxDrop + topPad + labelGap
  reading.cards.forEach((c, i) => {
    const cx = x0 + i * (cw + gap) + cw / 2
    const maxLabelW = i === 0 || i === n - 1 ? cw + 28 : cw + 10
    let y = labelsTop

    const posSize = fitSingleLine(ctx, c.position.toUpperCase(), 700, labelSizes.pos, labelSizes.posMin, PJS, maxLabelW)
    ctx.font = `700 ${posSize}px ${PJS}`
    ctx.fillStyle = acc.a
    ctx.textAlign = 'center'
    drawTracked(ctx, c.position.toUpperCase(), cx, baselineAt(y, posSize, posLineH, 0), posSize * 0.12, 'center')
    y += posLineH + 5

    const name = cardText(c.card, lang).name
    const nameSize = fitSingleLine(ctx, name, 600, labelSizes.name, labelSizes.nameMin, FR, maxLabelW + 10)
    ctx.font = `600 ${nameSize}px ${FR}`
    ctx.fillStyle = CREAM
    ctx.fillText(name, cx, baselineAt(y, nameSize, nameLineH, 0))
    y += nameLineH + 3

    const oriText = c.reversed ? S.reversed : S.upright
    const oriSize = fitSingleLine(ctx, oriText, 700, labelSizes.ori, labelSizes.oriMin, PJS, maxLabelW)
    ctx.font = `700 ${oriSize}px ${PJS}`
    ctx.fillStyle = c.reversed ? CABAI : PANDAN
    drawTracked(ctx, oriText.toUpperCase(), cx, baselineAt(y, oriSize, oriLineH, 0), oriSize * 0.09, 'center')
  })

  /* ---------- Pil statistik ---------- */
  ctx.save()
  ctx.fillStyle = 'rgba(247,238,219,0.055)'
  ctx.strokeStyle = hexToRgba(acc.a, 0.26)
  ctx.lineWidth = 1.5
  cornerRadius(ctx, M, pillTop, CW, pillH, pillH / 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  const padX = story ? 34 : 26
  const cell1 = M + padX
  const cellW = [CW * 0.42, CW * 0.24, CW * 0.34]
  const col2 = M + cellW[0]
  const col3 = col2 + cellW[1]
  // Garis pemisah
  ctx.strokeStyle = 'rgba(247,238,219,0.12)'
  ctx.lineWidth = 1.2
  for (const sx of [col2, col3]) {
    ctx.beginPath()
    ctx.moveTo(sx, pillTop + pillH * 0.24)
    ctx.lineTo(sx, pillTop + pillH * 0.76)
    ctx.stroke()
  }

  const labSize = story ? 14 : 12.5
  const labY = pillTop + (story ? 27 : 22)
  const valY = pillTop + pillH - (story ? 30 : 25)
  const valSize = story ? 34 : 28
  ctx.textBaseline = 'alphabetic'

  // Energi
  ctx.textAlign = 'left'
  ctx.font = `700 ${labSize}px ${PJS}`
  ctx.fillStyle = FAINT
  drawTracked(ctx, S.energy.toUpperCase(), cell1, labY, labSize * 0.16, 'left')
  ctx.font = `700 ${valSize}px ${FR}`
  ctx.fillStyle = CREAM
  const scoreStr = String(reading.vibe.score)
  ctx.fillText(scoreStr, cell1, valY)
  const scoreW = ctx.measureText(scoreStr).width
  ctx.font = `600 ${story ? 19 : 16}px ${PJS}`
  ctx.fillStyle = DIM
  const suffix = `/100 · ${reading.vibe.label}`
  const suffixSize = fitSingleLine(ctx, suffix, 600, story ? 19 : 16, 12, PJS, cellW[0] - scoreW - padX * 2 - 4)
  ctx.font = `600 ${suffixSize}px ${PJS}`
  ctx.fillText(suffix, cell1 + scoreW + 8, valY - 2)
  const barW = cellW[0] - padX * 2
  const barH = 6
  const barY = pillTop + pillH - (story ? 17 : 14)
  ctx.fillStyle = 'rgba(247,238,219,0.14)'
  cornerRadius(ctx, cell1, barY, barW, barH, barH / 2)
  ctx.fill()
  const barGrad = ctx.createLinearGradient(cell1, 0, cell1 + barW, 0)
  barGrad.addColorStop(0, acc.a)
  barGrad.addColorStop(1, acc.b)
  ctx.fillStyle = barGrad
  cornerRadius(ctx, cell1, barY, Math.max(barH, (barW * reading.vibe.score) / 100), barH, barH / 2)
  ctx.fill()

  // Angka hoki
  ctx.textAlign = 'left'
  ctx.font = `700 ${labSize}px ${PJS}`
  ctx.fillStyle = FAINT
  drawTracked(ctx, S.luckyNumber.toUpperCase(), col2 + padX, labY, labSize * 0.16, 'left')
  ctx.font = `700 ${valSize}px ${FR}`
  ctx.fillStyle = CREAM
  ctx.fillText(String(reading.lucky.number), col2 + padX, valY)

  // Warna hoki
  ctx.font = `700 ${labSize}px ${PJS}`
  ctx.fillStyle = FAINT
  drawTracked(ctx, S.luckyColor.toUpperCase(), col3 + padX, labY, labSize * 0.16, 'left')
  const swR = story ? 14 : 12
  const swX = col3 + padX + swR
  const swY = valY - valSize * 0.32
  ctx.beginPath()
  ctx.arc(swX, swY, swR, 0, Math.PI * 2)
  ctx.fillStyle = reading.lucky.color.hex
  ctx.fill()
  ctx.strokeStyle = 'rgba(247,238,219,0.55)'
  ctx.lineWidth = 2
  ctx.stroke()
  const colorNameX = swX + swR + 12
  const colorMaxW = M + CW - padX - colorNameX
  const colorName = reading.lucky.color.name
  const colorSize = fitSingleLine(ctx, colorName, 700, valSize, 18, FR, colorMaxW)
  ctx.font = `700 ${colorSize}px ${FR}`
  ctx.fillStyle = CREAM
  ctx.fillText(colorName, colorNameX, valY)

  /* ---------- Kaki ---------- */
  ctx.font = `600 ${story ? 18 : 17}px ${PJS}`
  ctx.fillStyle = DIM
  ctx.textAlign = 'left'
  ctx.fillText(S.code(reading.code), M, footerBaseline)
  ctx.textAlign = 'right'
  ctx.fillStyle = FAINT
  ctx.fillText(S.credit, W - M, footerBaseline)

  return canvas
}

/* ------------------------------------------------------------------ */
/* Tautan, unduh, bagikan                                              */
/* ------------------------------------------------------------------ */

export function shareLink(reading: Reading): string {
  const picks: CardPick[] = reading.cards.map((c) => ({ cardId: c.card.id, reversed: c.reversed }))
  const token = encodeReading(reading, picks)
  return `${window.location.origin}${window.location.pathname}${window.location.search}#r=${token}`
}

export async function copyShareLink(reading: Reading): Promise<boolean> {
  const link = shareLink(reading)
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(link)
      return true
    }
  } catch {
    /* lanjut ke fallback */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = link
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-1000px'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

export function shareFileName(reading: Reading, format: ShareFormat = 'story'): string {
  return `meja-ramal-${reading.code}-${format}.png`
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Failed to create the image.')
  return blob
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export async function downloadShareImage(reading: Reading, opts: ShareOptions = {}): Promise<void> {
  const format: ShareFormat = opts.format === 'feed' ? 'feed' : 'story'
  const canvas = await renderShareCanvas(reading, { ...opts, format })
  const blob = await canvasToPngBlob(canvas)
  downloadBlob(blob, shareFileName(reading, format))
}

export type ShareFileResult = 'shared' | 'unsupported' | 'cancelled' | 'failed'

/** Bagikan file PNG lewat Web Share API (bila didukung); selain itu kembalikan 'unsupported'. */
export async function shareImageBlob(blob: Blob, filename: string, title: string): Promise<ShareFileResult> {
  try {
    const file = new File([blob], filename, { type: 'image/png' })
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
    if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], title })
      return 'shared'
    }
    return 'unsupported'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    return 'failed'
  }
}
