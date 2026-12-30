import { create } from 'zustand'
import { CARDS } from '../data/cards'
import {
  isSampleQuestion,
  localizedQuestion,
  pickCountOf,
  randomCategorySample,
  type CategoryId,
  type SpreadId,
  type ToneId,
} from '../data/game'
import { buildReading, type CardPick, type Reading } from '../engine/reading'
import { mulberry32, randomSeed, sample, shuffle } from '../engine/rng'
import { decodeReading, encodeReading, readShareHash, writeShareHash } from '../engine/link'
import { aiCacheKey, emptyAiPartial, parseAiSections, type AiErrorCode, type AiStreamState } from '../engine/ai'
import { aiStorageKey, fetchAiStatus, loadAiCache, saveAiCache, streamAiReading } from '../engine/aiClient'
import { DEFAULT_LANG, isLang, type Lang } from '../i18n/lang'
import { sound } from '../audio/sound'

export type Phase = 'loading' | 'menu' | 'shuffle' | 'pick' | 'reveal' | 'reading'

export interface HistoryEntry {
  id: string
  createdAt: number
  question: string
  category: CategoryId
  tone: ToneId
  spreadId: SpreadId
  seed: number
  picks: CardPick[]
}

const DEFAULT_ORDER = CARDS.map((c) => c.id)
const HISTORY_KEY = 'meja-ramal:history'
const SOUND_KEY = 'meja-ramal:sound'
const LANG_KEY = 'meja-ramal:lang'
const AI_PREF_KEY = 'meja-ramal:ai'

/* Modul-scope: timer & RNG tidak perlu memicu render. */
let timers: Array<ReturnType<typeof setTimeout>> = []
let rng: (() => number) | null = null
let booted = false
let toastTimer: ReturnType<typeof setTimeout> | null = null
let aiAbort: AbortController | null = null

function abortAi(): void {
  if (aiAbort) {
    aiAbort.abort()
    aiAbort = null
  }
}

function clearTimers(): void {
  timers.forEach(clearTimeout)
  timers = []
}

function later(fn: () => void, ms: number): void {
  timers.push(setTimeout(fn, ms))
}

function reducedMotionNow(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const data = JSON.parse(raw) as HistoryEntry[]
    if (!Array.isArray(data)) return []
    return data.filter((e) => e && typeof e.id === 'string' && e.seed).slice(0, 12)
  } catch {
    return []
  }
}

function saveHistory(history: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 12)))
  } catch {
    /* penyimpanan penuh atau mode privat: abaikan */
  }
}

function makeEntry(reading: Reading, picks: CardPick[], createdAt: number): HistoryEntry {
  return {
    id: `${reading.seed}-${createdAt}`,
    createdAt,
    question: reading.question,
    category: reading.category,
    tone: reading.tone,
    spreadId: reading.spreadId,
    seed: reading.seed,
    picks: picks.map((p) => ({ ...p })),
  }
}

const picksOfReading = (reading: Reading): CardPick[] =>
  reading.cards.map((c) => ({ cardId: c.card.id, reversed: c.reversed }))

export interface GameState {
  phase: Phase
  lang: Lang
  tone: ToneId
  spreadId: SpreadId
  category: CategoryId
  question: string
  seed: number | null
  deckOrder: string[]
  offer: string[]
  picked: CardPick[]
  revealed: number
  reading: Reading | null
  focusedSlot: number | null
  hoveredId: string | null
  soundOn: boolean
  reducedMotion: boolean
  history: HistoryEntry[]
  historyOpen: boolean
  settingsOpen: boolean
  /** Cerita AI — opsional, diaktifkan lewat dialog Pengaturan. */
  aiEnabled: boolean
  aiStatus: 'checking' | 'ready' | 'no_key' | 'unreachable'
  aiModel: string
  aiLimit: number
  ai: AiStreamState | null
  toast: { id: number; text: string } | null
  shuffleEpoch: number
  offerEpoch: number
  pickEpoch: number
  flipEpoch: number
  /** Benar setelah kanvas 3D siap; dipakai untuk menutup tirai pemuatan. */
  sceneReady: boolean
  /** true bila ramalan dibuka dari tautan bagikan (bukan hasil interaksi di sesi ini). */
  fromShare: boolean
  /** Ukuran viewport untuk tata letak 3D yang responsif. */
  viewport: { width: number; height: number; portrait: boolean }

  boot: () => void
  markSceneReady: () => void
  setViewport: (width: number, height: number) => void
  setLang: (lang: Lang) => void
  setTone: (tone: ToneId) => void
  setSpread: (spreadId: SpreadId) => void
  setCategory: (category: CategoryId) => void
  setQuestion: (question: string) => void
  /** Isi kolom pertanyaan dengan contoh acak lain untuk topik yang sedang aktif. */
  pickSampleQuestion: () => void
  startReading: () => void
  startDaily: () => void
  restartSame: () => void
  backToMenu: () => void
  pickCard: (id: string) => void
  pickRandom: () => void
  focusSlot: (slot: number | null) => void
  setHovered: (id: string | null) => void
  toggleSound: () => void
  setHistoryOpen: (open: boolean) => void
  openHistoryEntry: (id: string) => void
  clearHistory: () => void
  setSettingsOpen: (open: boolean) => void
  refreshAiStatus: () => Promise<void>
  toggleAi: () => void
  retryAi: () => void
  toastMsg: (text: string) => void
  dismissToast: (id: number) => void
}

export const useGame = create<GameState>()((set, get) => {
  const beginReading = () => {
    const s = get()
    clearTimers()
    abortAi()
    const seed = randomSeed()
    rng = mulberry32(seed)
    const deckOrder = shuffle(DEFAULT_ORDER, rng)
    set({
      seed,
      deckOrder,
      offer: [],
      picked: [],
      revealed: 0,
      reading: null,
      focusedSlot: null,
      hoveredId: null,
      fromShare: false,
      ai: null,
      shuffleEpoch: performance.now(),
      phase: 'shuffle',
    })
    writeShareHash(null)
    sound.startMusic()
    sound.shuffle()
    later(
      () => {
        const cur = get()
        if (cur.phase !== 'shuffle') return
        const remaining = cur.deckOrder.filter((id) => !cur.picked.some((p) => p.cardId === id))
        const offer = sample(remaining, 9, rng ?? Math.random)
        set({ offer, offerEpoch: performance.now(), phase: 'pick' })
        sound.deal()
      },
      s.reducedMotion ? 500 : 2500,
    )
  }

  const beginOffer = () => {
    const cur = get()
    if (cur.phase !== 'pick' && cur.phase !== 'shuffle') return
    const remaining = cur.deckOrder.filter((id) => !cur.picked.some((p) => p.cardId === id))
    const offer = sample(remaining, 9, rng ?? Math.random)
    set({ offer, offerEpoch: performance.now(), phase: 'pick' })
    sound.deal()
  }

  const startReveal = () => {
    const cur = get()
    if (cur.phase === 'menu' || cur.phase === 'loading' || cur.phase === 'reading') return
    const count = pickCountOf(cur.spreadId)
    set({ phase: 'reveal', focusedSlot: null, hoveredId: null })
    const first = cur.reducedMotion ? 200 : 700
    const gap = cur.reducedMotion ? 220 : 900
    for (let i = 0; i < count; i++) {
      later(
        () => {
          if (get().phase !== 'reveal') return
          set({ revealed: i + 1, flipEpoch: performance.now() })
          sound.flip(i)
        },
        first + i * gap,
      )
    }
    later(
      () => {
        const s = get()
        if (s.phase !== 'reveal') return
        const seed = s.seed ?? randomSeed()
        const picks = s.picked
        const now = Date.now()
        const reading = buildReading({
          lang: s.lang,
          seed,
          question: s.question,
          category: s.category,
          tone: s.tone,
          spreadId: s.spreadId,
          picks,
          createdAt: now,
        })
        const entry = makeEntry(reading, picks, now)
        const history = [entry, ...s.history.filter((h) => h.id !== entry.id)].slice(0, 12)
        saveHistory(history)
        writeShareHash(encodeReading(reading, picks))
        set({ phase: 'reading', revealed: picks.length, reading, history })
        sound.complete()
        runAi()
      },
      first + (count - 1) * gap + (cur.reducedMotion ? 350 : 1250),
    )
  }

  /**
   * Mulai (atau ambil dari cache localStorage) "Cerita AI" untuk bacaan yang sedang aktif.
   * Tidak melakukan apa pun bila AI nonaktif, belum siap, atau tidak ada bacaan.
   */
  const runAi = () => {
    const s = get()
    const reading = s.reading
    if (!reading || !s.aiEnabled || s.aiStatus !== 'ready') {
      if ((!s.aiEnabled || !s.reading) && s.ai) set({ ai: null })
      return
    }
    const key = aiCacheKey(reading)
    if (s.ai && s.ai.key === key && (s.ai.status === 'loading' || s.ai.status === 'streaming')) return

    const model = s.aiModel || 'deepseek-chat'
    const storageKey = aiStorageKey(model, key)
    const cached = loadAiCache(storageKey)
    if (cached) {
      abortAi()
      set({
        ai: {
          key,
          status: 'done',
          headline: cached.headline,
          verdict: cached.verdict,
          positions: cached.positions,
          thread: cached.thread,
          actions: cached.actions,
          fromCache: true,
          model,
        },
      })
      return
    }

    abortAi()
    const controller = new AbortController()
    aiAbort = controller
    set({ ai: { key, status: 'loading', ...emptyAiPartial() } })
    let raw = ''
    const fail = (code: AiErrorCode) => {
      if (aiAbort !== controller) return
      aiAbort = null
      set({ ai: { key, status: 'error', ...emptyAiPartial(), error: code } })
    }
    streamAiReading(
      {
        lang: reading.lang,
        seed: reading.seed,
        question: reading.question,
        category: reading.category,
        tone: reading.tone,
        spreadId: reading.spreadId,
        picks: picksOfReading(reading),
      },
      {
        onDelta: (text) => {
          if (aiAbort !== controller) return
          raw += text
          const partial = parseAiSections(raw)
          set({
            ai: {
              key,
              status: 'streaming',
              headline: partial.headline,
              verdict: partial.verdict,
              positions: partial.positions,
              thread: partial.thread,
              actions: partial.actions,
            },
          })
        },
        onDone: (aiReading, doneModel, cachedFlag) => {
          if (aiAbort !== controller) return
          aiAbort = null
          const finalModel = doneModel || model
          saveAiCache(aiStorageKey(finalModel, key), aiReading)
          set({
            ai: {
              key,
              status: 'done',
              headline: aiReading.headline,
              verdict: aiReading.verdict,
              positions: aiReading.positions,
              thread: aiReading.thread,
              actions: aiReading.actions,
              model: finalModel,
              fromCache: cachedFlag,
            },
          })
        },
        onError: (code) => fail(code),
      },
      controller.signal,
    ).catch(() => fail('network'))
  }

  return {
    phase: 'loading',
    lang: DEFAULT_LANG,
    tone: 'santai',
    spreadId: 'tiga',
    category: 'umum',
    question: '',
    seed: null,
    deckOrder: DEFAULT_ORDER,
    offer: [],
    picked: [],
    revealed: 0,
    reading: null,
    focusedSlot: null,
    hoveredId: null,
    soundOn: true,
    reducedMotion: false,
    history: [],
    historyOpen: false,
    settingsOpen: false,
    aiEnabled: true,
    aiStatus: 'checking',
    aiModel: '',
    aiLimit: 30,
    ai: null,
    toast: null,
    shuffleEpoch: 0,
    offerEpoch: 0,
    pickEpoch: 0,
    flipEpoch: 0,
    sceneReady: false,
    fromShare: false,
    viewport: { width: 1440, height: 900, portrait: false },

    setViewport: (width, height) => {
      const portrait = width / Math.max(1, height) < 0.82
      const cur = get().viewport
      if (cur.width === width && cur.height === height && cur.portrait === portrait) return
      set({ viewport: { width, height, portrait } })
    },

    boot: () => {
      if (booted) return
      booted = true
      const history = loadHistory()
      let soundOn = true
      let lang: Lang = DEFAULT_LANG
      // Cerita AI aktif secara default; hanya nonaktif bila pengguna mematikannya (tersimpan 'off').
      let aiEnabled = true
      try {
        soundOn = localStorage.getItem(SOUND_KEY) !== 'off'
        const savedLang = localStorage.getItem(LANG_KEY)
        if (isLang(savedLang)) lang = savedLang
        aiEnabled = localStorage.getItem(AI_PREF_KEY) !== 'off'
      } catch {
        /* abaikan */
      }
      sound.setMuted(!soundOn)
      const reduced = reducedMotionNow()
      set({ history, soundOn, reducedMotion: reduced, lang, aiEnabled })

      if (typeof window !== 'undefined' && window.matchMedia) {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
        const onChange = (e: MediaQueryListEvent) => set({ reducedMotion: e.matches })
        mq.addEventListener('change', onChange)
      }

      // Buka ramalan dari tautan bagikan bila ada (bahasa mengikuti tautan).
      const token = readShareHash()
      if (token) {
        const shared = decodeReading(token)
        if (shared) {
          const reading = buildReading({
            lang: shared.lang,
            seed: shared.seed,
            question: shared.q,
            category: shared.cat,
            tone: shared.tone,
            spreadId: shared.sp,
            picks: shared.picks,
            createdAt: Date.now(),
          })
          set({
            lang: shared.lang,
            question: reading.question,
            category: shared.cat,
            tone: shared.tone,
            spreadId: shared.sp,
            seed: shared.seed,
            deckOrder: DEFAULT_ORDER,
            picked: shared.picks,
            revealed: shared.picks.length,
            reading,
            phase: 'reading',
            fromShare: true,
            offer: [],
          })
        } else {
          writeShareHash(null)
        }
      }

      // Cek ketersediaan "Cerita AI" di server (dan langsung mulai bila aktif + ada bacaan).
      void get().refreshAiStatus()
    },

    markSceneReady: () => {
      if (get().sceneReady) return
      set({ sceneReady: true })
      // Beri jeda singkat agar kamera & kartu sempat "bernapas" sebelum tirai dibuka.
      window.setTimeout(() => {
        if (get().phase === 'loading') set({ phase: 'menu' })
      }, 450)
    },

    setLang: (next) => {
      const cur = get()
      if (cur.lang === next) return
      try {
        localStorage.setItem(LANG_KEY, next)
      } catch {
        /* abaikan */
      }
      // Contoh bawaan diterjemahkan dengan indeks yang sama; pertanyaan tulisan pengguna dipertahankan.
      const question = isSampleQuestion(cur.question) ? localizedQuestion(cur.question, cur.category, next) : cur.question
      let reading = cur.reading
      if (reading) {
        const picks = picksOfReading(reading)
        const rq = isSampleQuestion(reading.question)
          ? localizedQuestion(reading.question, reading.category, next)
          : reading.question
        reading = buildReading({
          lang: next,
          seed: reading.seed,
          question: rq,
          category: reading.category,
          tone: reading.tone,
          spreadId: reading.spreadId,
          picks,
          createdAt: reading.createdAt,
        })
        writeShareHash(encodeReading(reading, picks))
      }
      set({ lang: next, question, reading })
      runAi()
      sound.tap()
    },

    setTone: (tone) => {
      sound.tap()
      set({ tone })
    },
    setSpread: (spreadId) => {
      sound.tap()
      set({ spreadId, focusedSlot: null })
    },
    setCategory: (category) => {
      sound.tap()
      const cur = get()
      const replace = cur.question.trim() === '' || isSampleQuestion(cur.question)
      set({
        category,
        question: replace ? randomCategorySample(category, cur.lang, cur.question) : cur.question,
      })
    },
    setQuestion: (question) => set({ question: question.slice(0, 140) }),

    pickSampleQuestion: () => {
      sound.tap()
      const cur = get()
      set({ question: randomCategorySample(cur.category, cur.lang, cur.question) })
    },

    startReading: () => {
      sound.unlock()
      sound.tap()
      const cur = get()
      if (!cur.question.trim()) set({ question: randomCategorySample(cur.category, cur.lang) })
      beginReading()
    },

    startDaily: () => {
      sound.unlock()
      sound.tap()
      const { lang } = get()
      set({
        spreadId: 'satu',
        category: 'hari',
        question: randomCategorySample('hari', lang),
      })
      beginReading()
    },

    restartSame: () => {
      sound.tap()
      beginReading()
    },

    backToMenu: () => {
      clearTimers()
      abortAi()
      writeShareHash(null)
      set({
        phase: 'menu',
        seed: null,
        deckOrder: DEFAULT_ORDER,
        offer: [],
        picked: [],
        revealed: 0,
        reading: null,
        focusedSlot: null,
        hoveredId: null,
        fromShare: false,
        ai: null,
      })
    },

    pickCard: (id) => {
      const s = get()
      if (s.phase !== 'pick' || s.offer.length === 0 || !s.offer.includes(id)) return
      const count = pickCountOf(s.spreadId)
      if (s.picked.length >= count) return
      const reversed = (rng ?? Math.random)() < 0.3
      const picked = [...s.picked, { cardId: id, reversed }]
      set({ picked, offer: [], pickEpoch: performance.now(), hoveredId: null })
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = ''
      }
      sound.pick(picked.length - 1)
      if (picked.length >= count) {
        later(() => startReveal(), s.reducedMotion ? 300 : 760)
      } else {
        later(() => beginOffer(), s.reducedMotion ? 280 : 860)
      }
    },

    pickRandom: () => {
      const s = get()
      if (s.phase !== 'pick' || s.offer.length === 0) return
      const roll = (rng ?? Math.random)()
      const id = s.offer[Math.min(s.offer.length - 1, Math.floor(roll * s.offer.length))]
      get().pickCard(id)
    },

    focusSlot: (slot) => {
      const cur = get()
      set({ focusedSlot: cur.focusedSlot === slot ? null : slot })
    },

    setHovered: (id) => {
      if (get().hoveredId !== id) set({ hoveredId: id })
    },

    toggleSound: () => {
      const soundOn = !get().soundOn
      sound.setMuted(!soundOn)
      if (soundOn) {
        // Pastikan audio hidup lagi (resume di dalam gestur klik) dan musik menyala.
        sound.unlock()
        sound.startMusic()
        sound.tap()
      }
      try {
        localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off')
      } catch {
        /* abaikan */
      }
      set({ soundOn })
    },

    setHistoryOpen: (open) => set({ historyOpen: open }),

    openHistoryEntry: (id) => {
      const cur = get()
      const entry = cur.history.find((h) => h.id === id)
      if (!entry) return
      clearTimers()
      const question = localizedQuestion(entry.question, entry.category, cur.lang)
      const reading = buildReading({
        lang: cur.lang,
        seed: entry.seed,
        question,
        category: entry.category,
        tone: entry.tone,
        spreadId: entry.spreadId,
        picks: entry.picks,
        createdAt: entry.createdAt,
      })
      writeShareHash(encodeReading(reading, entry.picks))
      set({
        question: reading.question,
        category: entry.category,
        tone: entry.tone,
        spreadId: entry.spreadId,
        seed: entry.seed,
        deckOrder: DEFAULT_ORDER,
        offer: [],
        picked: entry.picks,
        revealed: entry.picks.length,
        reading,
        focusedSlot: null,
        hoveredId: null,
        phase: 'reading',
        historyOpen: false,
        fromShare: false,
      })
      runAi()
      sound.startMusic()
      sound.tap()
    },

    clearHistory: () => {
      saveHistory([])
      set({ history: [] })
    },

    setSettingsOpen: (open) => {
      set({ settingsOpen: open })
      if (open) void get().refreshAiStatus()
    },

    refreshAiStatus: async () => {
      try {
        const st = await fetchAiStatus()
        set({ aiStatus: st.available ? 'ready' : 'no_key', aiModel: st.model, aiLimit: st.limit })
        if (st.available) runAi()
        else if (get().ai) set({ ai: null })
      } catch {
        set({ aiStatus: 'unreachable' })
      }
    },

    toggleAi: () => {
      const aiEnabled = !get().aiEnabled
      try {
        localStorage.setItem(AI_PREF_KEY, aiEnabled ? 'on' : 'off')
      } catch {
        /* abaikan */
      }
      sound.tap()
      if (!aiEnabled) {
        abortAi()
        set({ aiEnabled: false, ai: null })
      } else {
        set({ aiEnabled: true })
        if (get().aiStatus === 'ready') runAi()
        else void get().refreshAiStatus()
      }
    },

    retryAi: () => {
      abortAi()
      set({ ai: null })
      if (get().aiStatus === 'ready') runAi()
      else void get().refreshAiStatus()
    },

    toastMsg: (text) => {
      const id = Date.now()
      if (toastTimer) clearTimeout(toastTimer)
      set({ toast: { id, text } })
      toastTimer = setTimeout(() => {
        if (get().toast?.id === id) set({ toast: null })
      }, 3400)
    },

    dismissToast: (id) => {
      if (get().toast?.id === id) set({ toast: null })
    },
  }
})
