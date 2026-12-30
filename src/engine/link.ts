import { CARD_BY_ID } from '../data/cards'
import { SPREAD_IDS, TONE_IDS, type CategoryId, type SpreadId, type ToneId } from '../data/game'
import { isLang, type Lang } from '../i18n/lang'
import { pickCountOf } from '../data/game'
import type { CardPick, Reading } from './reading'

export interface SharedReading {
  v: 1
  lang: Lang
  q: string
  cat: CategoryId
  tone: ToneId
  sp: SpreadId
  seed: number
  picks: CardPick[]
}

const CATEGORY_IDS: CategoryId[] = ['cinta', 'karier', 'uang', 'teman', 'hari', 'umum']

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  bytes.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4)
  const bin = atob(padded)
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeReading(reading: Reading, picks: CardPick[]): string {
  const payload: SharedReading = {
    v: 1,
    lang: reading.lang,
    q: reading.question,
    cat: reading.category,
    tone: reading.tone,
    sp: reading.spreadId,
    seed: reading.seed,
    picks: picks.map((p) => ({ cardId: p.cardId, reversed: p.reversed })),
  }
  return toBase64Url(JSON.stringify(payload))
}

export function decodeReading(token: string): SharedReading | null {
  try {
    const raw = JSON.parse(fromBase64Url(token)) as Partial<SharedReading>
    if (!raw || raw.v !== 1) return null
    if (typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null
    if (typeof raw.q !== 'string' || raw.q.length > 200) return null
    if (typeof raw.sp !== 'string' || !SPREAD_IDS.includes(raw.sp as SpreadId)) return null
    if (typeof raw.tone !== 'string' || !TONE_IDS.includes(raw.tone as ToneId)) return null
    if (typeof raw.cat !== 'string' || !CATEGORY_IDS.includes(raw.cat as CategoryId)) return null
    const lang: Lang = isLang(raw.lang) ? raw.lang : 'en'
    const sp = raw.sp as SpreadId
    const need = pickCountOf(sp)
    if (!Array.isArray(raw.picks) || raw.picks.length !== need) return null
    const seen = new Set<string>()
    const picks: CardPick[] = []
    for (const p of raw.picks) {
      if (!p || typeof p.cardId !== 'string' || !CARD_BY_ID[p.cardId] || typeof p.reversed !== 'boolean') return null
      if (seen.has(p.cardId)) return null
      seen.add(p.cardId)
      picks.push({ cardId: p.cardId, reversed: p.reversed })
    }
    return {
      v: 1,
      lang,
      q: raw.q,
      cat: raw.cat as CategoryId,
      tone: raw.tone as ToneId,
      sp,
      seed: raw.seed >>> 0,
      picks,
    }
  } catch {
    return null
  }
}

export function readShareHash(): string | null {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash
  const match = /[#&]r=([A-Za-z0-9_-]+)/.exec(hash)
  return match ? match[1] : null
}

export function writeShareHash(token: string | null): void {
  if (typeof window === 'undefined') return
  const base = window.location.pathname + window.location.search
  const next = token ? `${base}#r=${token}` : base
  if (window.location.pathname + window.location.search + window.location.hash !== next) {
    window.history.replaceState(null, '', next)
  }
}
