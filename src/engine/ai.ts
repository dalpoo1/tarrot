import { localizedQuestion } from '../data/game'
import type { Reading } from './reading'

/**
 * Kontrak bersama klien ↔ server untuk "Cerita AI" (DeepSeek).
 * Modul ini murni (tanpa DOM / Node API) sehingga bisa dipakai di browser dan serverless function.
 *
 * Sejak v4, keluaran AI terstruktur per segmen konteks (posisi kartu → benang merah → langkah →
 * headline), sehingga UI bisa membacanya sebagai blok bernomor yang terarah dan punchline-nya
 * dipakai di kartu bagikan. Bahasa isi bacaan mengikuti `lang` bacaan; hanya persona Gen Z
 * yang selalu berbahasa Indonesia.
 */

export const AI_PROMPT_VERSION = 'v4'
export const AI_DAILY_LIMIT_DEFAULT = 30

/** Penanda bagian di keluaran AI (diparse bertahap saat streaming). */
export const AI_MARKER_VERDICT = '[[VERDICT]]'
export const AI_MARKER_THREAD = '[[THREAD]]'
export const AI_MARKER_ACTION = '[[ACTION]]'
export const AI_MARKER_HEADLINE = '[[HEADLINE]]'
export const aiMarkerPosition = (index: number): string => `[[POSITION ${index + 1}]]`

export interface AiReading {
  /** Punchline/hook untuk dibagikan — ditulis AI paling akhir, tampil paling atas di panel & kartu share. */
  headline: string
  verdict: string
  /** Satu penjelasan kontekstual per kartu, sesuai urutan kartu & posisi spread. */
  positions: string[]
  thread: string
  actions: string[]
}

export type AiPartial = AiReading

export type AiErrorCode =
  | 'not_configured'
  | 'rate_limited'
  | 'invalid_request'
  | 'upstream_auth'
  | 'upstream_quota'
  | 'upstream_rate'
  | 'upstream_error'
  | 'bad_output'
  | 'network'
  | 'timeout'

export interface AiStreamState {
  /** aiCacheKey(reading) untuk bacaan yang sedang ditampilkan. */
  key: string
  status: 'loading' | 'streaming' | 'done' | 'error'
  headline: string
  verdict: string
  positions: string[]
  thread: string
  actions: string[]
  error?: AiErrorCode
  fromCache?: boolean
  model?: string
}

export interface AiStatus {
  available: boolean
  configured: boolean
  mock: boolean
  model: string
  limit: number
}

export const emptyAiPartial = (): AiPartial => ({
  headline: '',
  verdict: '',
  positions: [],
  thread: '',
  actions: [],
})

/**
 * Kunci kanonik & deterministik untuk satu bacaan (dipakai untuk cache localStorage
 * dan cache memori di server). Pertanyaan sudah dibersihkan oleh buildReading.
 */
export function aiCacheKey(reading: Reading): string {
  const picks = reading.cards.map((c) => `${c.card.id}${c.reversed ? 'r' : 'u'}`).join(',')
  // Gen Z selalu berbahasa Indonesia: payload AI-nya dibangun dari versi Indonesia bacaan
  // (lihat buildAiPayload), jadi hasilnya tidak bergantung pada bahasa antarmuka. Kunci cache
  // dinormalisasi ke "id" + pertanyaan versi Indonesia agar ganti bahasa tidak memicu panggilan AI baru.
  const lockedId = reading.tone === 'genz'
  const lang = lockedId ? 'id' : reading.lang
  const question = lockedId ? localizedQuestion(reading.question, reading.category, 'id') : reading.question
  return [
    `v${AI_PROMPT_VERSION}`,
    lang,
    reading.seed >>> 0,
    reading.spreadId,
    reading.tone,
    reading.category,
    reading.cards.length,
    picks,
    question,
  ].join('|')
}

function cleanInline(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** Pisahkan blok ACTION menjadi langkah-langkah (satu per baris, tanpa bullet/penomoran). */
export function splitActionLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) =>
      line
        .replace(/^\s*(?:[-*•·–—]+|\d+[.)])\s*/, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
}

/**
 * Parse keluaran AI (lengkap atau parsial saat streaming) menjadi bagian-bagiannya.
 * Toleran terhadap spasi, huruf besar/kecil, dan penanda yang belum selesai diketik.
 */
export function parseAiSections(raw: string): AiPartial {
  // Buang penanda yang belum lengkap di ujung teks (mis. "[[POS").
  const text = raw.replace(/\[\[[^\]]*$/, '')
  // Toleran terhadap akhiran di dalam kurung siku, mis. "[[POSITION 1: Masa lalu]]".
  const re = /\[\[\s*(VERDICT|THREAD|ACTION|HEADLINE|POSITION\s+(\d+))\b[^\]\n]*\]\]/gi
  const hits: Array<{
    kind: 'verdict' | 'thread' | 'action' | 'headline' | 'position'
    index: number
    start: number
    end: number
  }> = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const tag = m[1].toUpperCase().replace(/\s+/g, ' ')
    if (tag === 'VERDICT') hits.push({ kind: 'verdict', index: 0, start: m.index, end: re.lastIndex })
    else if (tag === 'THREAD') hits.push({ kind: 'thread', index: 0, start: m.index, end: re.lastIndex })
    else if (tag === 'ACTION') hits.push({ kind: 'action', index: 0, start: m.index, end: re.lastIndex })
    else if (tag === 'HEADLINE') hits.push({ kind: 'headline', index: 0, start: m.index, end: re.lastIndex })
    else hits.push({ kind: 'position', index: Math.max(0, Number(m[2]) - 1), start: m.index, end: re.lastIndex })
  }

  let headlineRaw = ''
  let verdictRaw = ''
  let threadRaw = ''
  let actionRaw = ''
  const positionRaw: Record<number, string> = {}
  hits.forEach((hit, i) => {
    const next = hits[i + 1]
    const body = text.slice(hit.end, next ? next.start : text.length)
    if (hit.kind === 'headline') headlineRaw = body
    else if (hit.kind === 'verdict') verdictRaw = body
    else if (hit.kind === 'thread') threadRaw = body
    else if (hit.kind === 'action') actionRaw = body
    else positionRaw[hit.index] = body
  })

  const maxPos = Object.keys(positionRaw).reduce((acc, k) => Math.max(acc, Number(k)), -1)
  const positions: string[] = []
  for (let i = 0; i <= maxPos; i++) {
    positions.push(cleanInline(positionRaw[i] ?? ''))
  }

  return {
    headline: cleanInline(headlineRaw),
    verdict: cleanInline(verdictRaw),
    positions,
    thread: cleanInline(threadRaw),
    actions: splitActionLines(actionRaw),
  }
}

/** Buang tanda kutip pembungkus yang kadang ikut ditulis model di sekitar headline. */
function unwrapQuotes(text: string): string {
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ['“', '”'],
    ["'", "'"],
    ['‘', '’'],
  ]
  for (const [open, close] of pairs) {
    if (text.length > 2 && text.startsWith(open) && text.endsWith(close)) {
      return text.slice(1, -1).trim()
    }
  }
  return text
}

/** Headline yang aman dipakai di panel & kartu share: pakai jawaban model, atau turunkan dari verdict. */
function normalizeHeadline(raw: string, verdict: string): string {
  let h = unwrapQuotes(cleanInline(raw))
  if (h.length < 8) {
    const first = verdict.split(/(?<=[.!?])\s+/)[0] ?? verdict
    h = first.length > 90 ? `${first.slice(0, 89).replace(/\s+\S*$/, '')}…` : first
  }
  if (h.length > 120) {
    const cut = h.slice(0, 108).replace(/\s+\S*$/, '')
    h = `${cut}…`
  }
  return h
}

function validateAiReading(partial: AiPartial, cardCount: number): { reading: AiReading | null; reason: string | null } {
  const verdict = cleanInline(partial.verdict)
  const thread = cleanInline(partial.thread)
  if (verdict.length < 8 || verdict.length > 400) return { reading: null, reason: `verdict length ${verdict.length}` }
  if (thread.length < 15 || thread.length > 700) return { reading: null, reason: `thread length ${thread.length}` }

  const positions: string[] = []
  for (let i = 0; i < cardCount; i++) {
    const p = cleanInline(partial.positions[i] ?? '')
    if (p.length < 15 || p.length > 700) return { reading: null, reason: `position ${i + 1} length ${p.length}` }
    positions.push(p)
  }

  const actions = partial.actions
    .map((a) => cleanInline(a))
    .filter((a) => a.length > 0)
    .slice(0, 4)
  if (actions.length === 0) return { reading: null, reason: 'no actions' }
  if (actions.some((a) => a.length < 4 || a.length > 360)) return { reading: null, reason: 'action length' }

  const words = `${positions.join(' ')} ${thread}`.split(/\s+/).filter(Boolean).length
  if (words < 45) return { reading: null, reason: `too short (${words} words)` }

  const headline = normalizeHeadline(partial.headline, verdict)
  if (headline.length < 8) return { reading: null, reason: `headline length ${headline.length}` }

  return { reading: { headline, verdict, positions, thread, actions }, reason: null }
}

/** Validasi akhir: pastikan semua bagian penting ada sebelum dipakai & di-cache. */
export function finalizeAiReading(partial: AiPartial, cardCount: number): AiReading | null {
  return validateAiReading(partial, cardCount).reading
}

/** Alasan kegagalan validasi pertama (untuk log server); null bila lolos. */
export function diagnoseAiReading(partial: AiPartial, cardCount: number): string | null {
  return validateAiReading(partial, cardCount).reason
}
