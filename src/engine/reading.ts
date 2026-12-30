import { CARD_BY_ID, cardText, type Suit, type TarotCard } from '../data/cards'
import {
  LUCKY_COLORS,
  categorySample,
  isSampleQuestion,
  localizedQuestion,
  spread,
  type CategoryId,
  type SpreadId,
  type ToneId,
} from '../data/game'
import type { Lang } from '../i18n/lang'
import { NARRATIVE, type Band, type NarrativeCopy, type Relation } from './copy'
import { clamp, mulberry32, seedCode } from './rng'

export type { Band } from './copy'

export interface CardPick {
  cardId: string
  reversed: boolean
}

export interface DrawnCard {
  card: TarotCard
  reversed: boolean
  position: string
  slot: number
}

export type SectionKind = 'position' | 'thread' | 'action'

/** Satu segmen bacaan dengan peran konteks yang jelas (bukan sekadar paragraf lepas). */
export interface ReadingSection {
  id: string
  kind: SectionKind
  /** Judul segmen: posisi spread untuk segmen kartu, atau judul tematik untuk benang merah & langkah. */
  title: string
  body: string
  /** Indeks kartu (hanya untuk segmen `position`). */
  cardIndex?: number
}

export interface Reading {
  lang: Lang
  seed: number
  question: string
  category: CategoryId
  tone: ToneId
  spreadId: SpreadId
  cards: DrawnCard[]
  verdict: string
  /** Urutan segmen: kartu per posisi → benang merah → langkah berikutnya. */
  sections: ReadingSection[]
  vibe: {
    score: number
    band: Band
    label: string
    note: string
  }
  lucky: {
    number: number
    color: { hex: string; name: string }
  }
  dominant: Suit | 'campuran'
  code: string
  createdAt: number
}

/* ------------------------------------------------------------------ */
/* Helper kartu                                                        */
/* ------------------------------------------------------------------ */

export const keywordsOf = (card: TarotCard, reversed: boolean, lang: Lang): [string, string, string] => {
  const text = cardText(card, lang)
  return reversed ? text.kwR : text.kwU
}

export const meaningOf = (card: TarotCard, reversed: boolean, lang: Lang): string => {
  const text = cardText(card, lang)
  return reversed ? text.r : text.u
}

export const valenceOf = (card: TarotCard, reversed: boolean): number => (reversed ? -0.85 : 1) * card.v

const firstSentence = (text: string): string => {
  const idx = text.indexOf('. ')
  return idx === -1 ? text : text.slice(0, idx + 1)
}

const lcFirst = (text: string): string => (text ? text[0].toLowerCase() + text.slice(1) : text)

const fill = (template: string, vars: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '')

/* ------------------------------------------------------------------ */
/* Pertanyaan                                                          */
/* ------------------------------------------------------------------ */

export function cleanQuestion(raw: string, category: CategoryId, lang: Lang): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  if (!collapsed) return categorySample(category, lang)
  if (isSampleQuestion(collapsed)) return localizedQuestion(collapsed, category, lang)
  return collapsed.slice(0, 140)
}

/* ------------------------------------------------------------------ */
/* Relasi antar kartu untuk kata sambung                               */
/* ------------------------------------------------------------------ */

function relationOf(prev: number, curr: number): Relation {
  if (prev <= -0.5 && curr <= -0.5) return 'berat'
  if (prev < 0 && curr > 0.5) return 'lega'
  if (prev > 0.5 && curr < 0) return 'awas'
  if (prev > 0.5 && curr > 0.5) return 'dukung'
  return 'lapis'
}

/** Kalimat pengantar per kartu (tanpa arti lengkap), lalu arti dipasang di belakangnya. */
function threadIntro(
  copy: NarrativeCopy,
  tone: ToneId,
  index: number,
  prevValence: number | null,
  seenRelations: ReadonlySet<Relation>,
  cardName: string,
  valence: number,
  reversed: boolean,
  position: string,
  total: number,
  roll: number,
): { text: string; relation: Relation | null } {
  if (index === 0) {
    if (total === 1) {
      const line = copy.firstCardLine[tone][roll % copy.firstCardLine[tone].length]
      return { text: fill(line, { name: cardName, rev: reversed ? copy.revLabelSingle : '' }), relation: null }
    }
    const line = copy.firstPositionLine[tone][roll % copy.firstPositionLine[tone].length]
    return {
      text: fill(line, { name: cardName, rev: reversed ? copy.revLabel : '', position }),
      relation: null,
    }
  }
  const rel = relationOf(prevValence ?? 0, valence)
  const connector = (seenRelations.has(rel) ? copy.connectorsAlt : copy.connectors)[rel][tone]
  return {
    text: fill(copy.nextCard, {
      connector,
      name: cardName,
      rev: reversed ? copy.revLabelLong : '',
      position,
    }),
    relation: rel,
  }
}

/* ------------------------------------------------------------------ */
/* Perakitan bacaan                                                    */
/* ------------------------------------------------------------------ */

function bandOf(score: number): Band {
  if (score >= 76) return 'cerah'
  if (score >= 62) return 'hangat'
  if (score >= 46) return 'dinamis'
  if (score >= 32) return 'waspada'
  return 'badai'
}

function dominantOf(cards: DrawnCard[]): Suit | 'campuran' {
  const counts: Record<Suit, number> = { major: 0, wands: 0, cups: 0, swords: 0, pentacles: 0 }
  for (const c of cards) counts[c.card.suit]++
  if (cards.length === 1) return cards[0].card.suit
  if (counts.major * 2 >= cards.length) return 'major'
  const suits: Exclude<Suit, 'major'>[] = ['wands', 'cups', 'swords', 'pentacles']
  let best: Exclude<Suit, 'major'> | null = null
  let top = 0
  let tie = false
  for (const s of suits) {
    if (counts[s] > top) {
      top = counts[s]
      best = s
      tie = false
    } else if (counts[s] === top && top > 0) {
      tie = true
    }
  }
  if (!best || tie || top < 2) return 'campuran'
  return best
}

export interface BuildReadingInput {
  lang: Lang
  seed: number
  question: string
  category: CategoryId
  tone: ToneId
  spreadId: SpreadId
  picks: CardPick[]
  createdAt?: number
}

export function buildReading(input: BuildReadingInput): Reading {
  const lang = input.lang
  const copy = NARRATIVE[lang]
  const spreadInfo = spread(input.spreadId, lang)
  const picks = input.picks.slice(0, spreadInfo.pickCount)
  const cards: DrawnCard[] = picks.map((p, i) => ({
    card: CARD_BY_ID[p.cardId],
    reversed: p.reversed,
    position: spreadInfo.positions[i] ?? '',
    slot: i,
  }))
  const question = cleanQuestion(input.question, input.category, lang)
  const rnd = mulberry32((input.seed ^ 0x9e3779b9) >>> 0)

  // Skor energi: rata-rata valensi kartu, dipetakan ke 8..97 dengan sedikit jitter ber-seed.
  const weight = picks.length <= 1 ? 12 : picks.length === 2 ? 11 : picks.length === 3 ? 9 : picks.length === 4 ? 7 : 5.5
  const sum = cards.reduce((acc, c) => acc + valenceOf(c.card, c.reversed), 0)
  const score = clamp(Math.round(54 + sum * weight + (rnd() * 6 - 3)), 8, 97)
  let band = bandOf(score)
  // Untuk spread 1 kartu, kartu positif kuat tidak boleh jatuh di bawah "hangat".
  if (cards.length === 1) {
    const v = valenceOf(cards[0].card, cards[0].reversed)
    if (v >= 1.5 && score < 80) band = 'cerah'
    if (v <= -1.5 && score > 42) band = 'waspada'
  }

  const dominant = dominantOf(cards)
  const reversedCount = cards.filter((c) => c.reversed).length
  const upright = cards.length - reversedCount

  // 1. Segmen per posisi: satu blok konteks untuk tiap kartu.
  const roll = Math.floor(rnd() * 1000)
  const sections: ReadingSection[] = []
  let prevValence: number | null = null
  const seenRelations = new Set<Relation>()
  cards.forEach((c, i) => {
    const name = cardText(c.card, lang).name
    const intro = threadIntro(
      copy,
      input.tone,
      i,
      prevValence,
      seenRelations,
      name,
      valenceOf(c.card, c.reversed),
      c.reversed,
      c.position,
      cards.length,
      roll + i * 7,
    )
    const kw = keywordsOf(c.card, c.reversed, lang)
    const meaningLead = firstSentence(meaningOf(c.card, c.reversed, lang))
    let kwLine = ''
    if (i === 0 && cards.length === 1) {
      kwLine = ''
    } else if (i === 0) {
      kwLine = ` ${fill(copy.threadFirst, { k0: lcFirst(kw[0]), k1: lcFirst(kw[1]) })}`
    } else {
      kwLine = ` ${fill(copy.threadNext, { k0: lcFirst(kw[0]), k1: lcFirst(kw[1]) })}`
    }
    sections.push({
      id: `pos-${i}`,
      kind: 'position',
      title: c.position,
      cardIndex: i,
      body: `${intro.text}${kwLine} ${meaningLead}`,
    })
    prevValence = valenceOf(c.card, c.reversed)
    if (intro.relation) seenRelations.add(intro.relation)
  })

  // 2. Benang merah: sintesis hubungan antar kartu.
  const revLine =
    reversedCount === 0
      ? copy.revNone(cards.length)
      : reversedCount === cards.length
        ? copy.revAll(cards.length)
        : copy.revMixed(upright, reversedCount)
  const synthesis = `${copy.toneLead[input.tone]} ${lcFirst(copy.dominant[dominant])} ${revLine} ${copy.bandCopy[band]}`
  sections.push({ id: 'thread', kind: 'thread', title: copy.sectionThread, body: synthesis })

  // 3. Langkah berikutnya: saran konkret sesuai topik.
  sections.push({ id: 'action', kind: 'action', title: copy.sectionAction, body: copy.advice[input.category] })

  const luckyColor = LUCKY_COLORS[Math.floor(rnd() * LUCKY_COLORS.length)]
  const lucky = {
    number: 1 + Math.floor(rnd() * 99),
    color: { hex: luckyColor.hex, name: luckyColor.name[lang] },
  }

  return {
    lang,
    seed: input.seed,
    question,
    category: input.category,
    tone: input.tone,
    spreadId: input.spreadId,
    cards,
    verdict: copy.verdicts[band][input.tone],
    sections,
    vibe: { score, band, label: copy.vibe[band].label, note: copy.vibe[band].note },
    lucky,
    dominant,
    code: seedCode(input.seed),
    createdAt: input.createdAt ?? Date.now(),
  }
}
