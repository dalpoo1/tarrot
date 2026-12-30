import type { IncomingMessage, ServerResponse } from 'node:http'
import { CARD_BY_ID } from '../src/data/cards'
import { pickCountOf, SPREAD_IDS, TONE_IDS, type CategoryId, type SpreadId, type ToneId } from '../src/data/game'
import {
  AI_DAILY_LIMIT_DEFAULT,
  AI_MARKER_ACTION,
  AI_MARKER_HEADLINE,
  AI_MARKER_THREAD,
  AI_MARKER_VERDICT,
  aiCacheKey,
  aiMarkerPosition,
  diagnoseAiReading,
  finalizeAiReading,
  parseAiSections,
  type AiErrorCode,
  type AiReading,
} from '../src/engine/ai'
import { AI_SYSTEM_PROMPT, buildAiPayload, estimateTokens } from '../src/engine/aiPrompt'
import { buildReading, type CardPick, type Reading } from '../src/engine/reading'
import { isLang, type Lang } from '../src/i18n/lang'

/**
 * Serverless function: POST /api/reading (SSE stream) & GET /api/reading (status).
 *
 * - API key DeepSeek hanya ada di server (env DEEPSEEK_API_KEY).
 * - Satu panggilan DeepSeek per bacaan unik; hasil di-cache di memori instance (bonus) dan
 *   di localStorage klien (utama).
 * - Batas pemakaian: AI_DAILY_LIMIT (default 30) per IP per hari (UTC), hanya untuk cache miss.
 * - AI_MOCK=1: mode uji tanpa memanggil DeepSeek (mengalirkan cerita template sebagai mock).
 */

const CATEGORY_IDS: CategoryId[] = ['cinta', 'karier', 'uang', 'teman', 'hari', 'umum']
const UPSTREAM_TIMEOUT_MS = 26000
const MAX_BODY_BYTES = 16 * 1024
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const MEMORY_CACHE_MAX = 80

interface Config {
  apiKey: string
  model: string
  baseUrl: string
  limit: number
  mock: boolean
}

function getConfig(): Config {
  const rawLimit = Number(process.env.AI_DAILY_LIMIT)
  return {
    apiKey: (process.env.DEEPSEEK_API_KEY ?? '').trim(),
    model: (process.env.DEEPSEEK_MODEL ?? '').trim() || 'deepseek-chat',
    baseUrl: ((process.env.DEEPSEEK_BASE_URL ?? '').trim() || 'https://api.deepseek.com').replace(/\/+$/, ''),
    limit: Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : AI_DAILY_LIMIT_DEFAULT,
    mock: process.env.AI_MOCK === '1',
  }
}

/* ---------------- cache memori & rate limit (per instance) ---------------- */

const memoryCache = new Map<string, { at: number; reading: AiReading }>()
const rateBuckets = new Map<string, number>()

function cacheGet(key: string): AiReading | null {
  const hit = memoryCache.get(key)
  if (!hit) return null
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    memoryCache.delete(key)
    return null
  }
  return hit.reading
}

function cacheSet(key: string, reading: AiReading): void {
  if (memoryCache.size >= MEMORY_CACHE_MAX) {
    const oldest = memoryCache.keys().next().value
    if (oldest !== undefined) memoryCache.delete(oldest)
  }
  memoryCache.set(key, { at: Date.now(), reading })
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10)
}

function nextUtcMidnight(): string {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toISOString()
}

function clientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for']
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0]
  const real = req.headers['x-real-ip']
  return (first || (Array.isArray(real) ? real[0] : real) || req.socket?.remoteAddress || 'local').trim()
}

function rateCount(ip: string): number {
  const day = todayUtc()
  // Buang bucket hari-hari lama bila map mulai besar.
  if (rateBuckets.size > 600) {
    for (const key of rateBuckets.keys()) {
      if (!key.startsWith(`${day}|`)) rateBuckets.delete(key)
    }
  }
  return rateBuckets.get(`${day}|${ip}`) ?? 0
}

function rateIncrement(ip: string): void {
  const key = `${todayUtc()}|${ip}`
  rateBuckets.set(key, (rateBuckets.get(key) ?? 0) + 1)
}

/* ---------------- util HTTP ---------------- */

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  const body = JSON.stringify(data)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function startSse(res: ServerResponse): void {
  res.statusCode = 200
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders?.()
}

function sseSend(res: ServerResponse, data: unknown): void {
  if (res.writableEnded || res.destroyed) return
  res.write(`data: ${JSON.stringify(data)}\n\n`)
}

function sseEnd(res: ServerResponse): void {
  if (res.writableEnded) return
  res.write('data: [DONE]\n\n')
  res.end()
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const embedded = (req as unknown as { body?: unknown }).body
  if (embedded !== undefined) {
    return typeof embedded === 'string' ? JSON.parse(embedded) : embedded
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buf.length
    if (size > MAX_BODY_BYTES) throw new Error('body too large')
    chunks.push(buf)
  }
  const raw = Buffer.concat(chunks).toString('utf8') || '{}'
  return JSON.parse(raw)
}

/* ---------------- validasi & penyusunan bacaan ---------------- */

interface ValidPayload {
  lang: Lang
  seed: number
  question: string
  category: CategoryId
  tone: ToneId
  spreadId: SpreadId
  picks: CardPick[]
}

function validatePayload(raw: unknown): ValidPayload | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (!isLang(data.lang)) return null
  if (typeof data.seed !== 'number' || !Number.isFinite(data.seed)) return null
  if (typeof data.question !== 'string' || data.question.length > 200) return null
  if (typeof data.tone !== 'string' || !TONE_IDS.includes(data.tone as ToneId)) return null
  if (typeof data.spreadId !== 'string' || !SPREAD_IDS.includes(data.spreadId as SpreadId)) return null
  if (typeof data.category !== 'string' || !CATEGORY_IDS.includes(data.category as CategoryId)) return null
  const spreadId = data.spreadId as SpreadId
  const need = pickCountOf(spreadId)
  if (!Array.isArray(data.picks) || data.picks.length !== need) return null
  const seen = new Set<string>()
  const picks: CardPick[] = []
  for (const item of data.picks) {
    if (!item || typeof item !== 'object') return null
    const p = item as Record<string, unknown>
    if (typeof p.cardId !== 'string' || !CARD_BY_ID[p.cardId] || typeof p.reversed !== 'boolean') return null
    if (seen.has(p.cardId)) return null
    seen.add(p.cardId)
    picks.push({ cardId: p.cardId, reversed: p.reversed })
  }
  return {
    lang: data.lang,
    seed: data.seed >>> 0,
    question: data.question,
    category: data.category as CategoryId,
    tone: data.tone as ToneId,
    spreadId,
    picks,
  }
}

/* ---------------- mock (untuk pengujian tanpa API key) ---------------- */

function buildMockOutput(reading: Reading): string {
  const positionBodies = reading.cards.map(
    (_, i) => reading.sections.find((s) => s.kind === 'position' && s.cardIndex === i)?.body ?? '',
  )
  const threadBody = reading.sections.find((s) => s.kind === 'thread')?.body ?? ''
  const actionBody = reading.sections.find((s) => s.kind === 'action')?.body ?? ''

  // Susun penanda POSITION berurutan (1..n) tanpa duplikasi key.
  const parts: string[] = [AI_MARKER_VERDICT, `(mock) ${reading.verdict}`]
  reading.cards.forEach((_, i) => {
    parts.push(aiMarkerPosition(i), positionBodies[i])
  })
  parts.push(AI_MARKER_THREAD, threadBody)
  parts.push(AI_MARKER_ACTION, actionBody)
  parts.push(AI_MARKER_HEADLINE, mockHeadline(reading.verdict))
  return parts.join('\n')
}

/** Headline tiruan untuk mode mock: kalimat pertama verdict offline, dipotong agar muat di kartu. */
function mockHeadline(verdict: string): string {
  const flat = verdict.replace(/\s+/g, ' ').trim()
  const first = flat.split(/(?<=[.!?])\s+/)[0] ?? flat
  const cut = first.length > 84 ? `${first.slice(0, 83).replace(/\s+\S*$/, '')}…` : first
  return `(mock) ${cut}`
}

async function streamMock(res: ServerResponse, reading: Reading): Promise<void> {
  const text = buildMockOutput(reading)
  const chunkSize = 44
  for (let i = 0; i < text.length; i += chunkSize) {
    if (res.destroyed || res.writableEnded) return
    sseSend(res, { type: 'delta', text: text.slice(i, i + chunkSize) })
    await new Promise((r) => setTimeout(r, 16))
  }
  const parsed = finalizeAiReading(parseAiSections(text), reading.cards.length)
  if (parsed) sseSend(res, { type: 'done', reading: parsed, model: 'mock', cached: false })
  else sseSend(res, { type: 'error', error: 'bad_output' satisfies AiErrorCode })
  sseEnd(res)
}

/* ---------------- panggilan DeepSeek ---------------- */

function upstreamErrorCode(status: number): AiErrorCode {
  if (status === 401 || status === 403) return 'upstream_auth'
  if (status === 402) return 'upstream_quota'
  if (status === 429) return 'upstream_rate'
  return 'upstream_error'
}

async function streamFromDeepSeek(res: ServerResponse, reading: Reading, cfg: Config): Promise<void> {
  const payloadStr = buildAiPayload(reading)
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, UPSTREAM_TIMEOUT_MS)
  let finished = false
  res.on('close', () => {
    if (!finished) controller.abort()
  })

  const started = Date.now()
  let fullText = ''
  try {
    const upstream = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: 'system', content: AI_SYSTEM_PROMPT },
          { role: 'user', content: payloadStr },
        ],
        temperature: 0.85,
        max_tokens: 1100,
        stream: true,
      }),
      signal: controller.signal,
    })

    if (!upstream.ok || !upstream.body) {
      const detail = (await upstream.text().catch(() => '')).slice(0, 300)
      console.error(`[ai] upstream status ${upstream.status}: ${detail}`)
      sseSend(res, { type: 'error', error: upstreamErrorCode(upstream.status) })
      sseEnd(res)
      return
    }

    const reader = upstream.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let nl: number
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim()
        buffer = buffer.slice(nl + 1)
        if (!line.startsWith('data:')) continue
        const data = line.slice(5).trim()
        if (!data || data === '[DONE]') continue
        try {
          const parsed = JSON.parse(data) as {
            choices?: Array<{ delta?: { content?: string | null } }>
          }
          const delta = parsed.choices?.[0]?.delta?.content
          if (typeof delta === 'string' && delta.length > 0) {
            fullText += delta
            sseSend(res, { type: 'delta', text: delta })
          }
        } catch {
          /* baris SSE tidak lengkap / bukan JSON: abaikan */
        }
      }
    }

    const partial = parseAiSections(fullText)
    const result = finalizeAiReading(partial, reading.cards.length)
    if (!result) {
      console.error(`[ai] invalid output (${fullText.length} chars): ${diagnoseAiReading(partial, reading.cards.length)}`)
      sseSend(res, { type: 'error', error: 'bad_output' satisfies AiErrorCode })
      sseEnd(res)
      return
    }
    cacheSet(`${cfg.model}::${aiCacheKey(reading)}`, result)
    sseSend(res, { type: 'done', reading: result, model: cfg.model, cached: false })
    sseEnd(res)
    console.log(
      `[ai] ok model=${cfg.model} lang=${reading.lang} cards=${reading.cards.length} in~${estimateTokens(AI_SYSTEM_PROMPT + payloadStr)} out~${estimateTokens(fullText)} ms=${Date.now() - started}`,
    )
  } catch (err) {
    if (timedOut) {
      console.error('[ai] upstream timeout')
      sseSend(res, { type: 'error', error: 'timeout' satisfies AiErrorCode })
    } else if (controller.signal.aborted) {
      /* klien memutus koneksi: tidak perlu mengirim apa pun */
    } else {
      console.error('[ai] upstream error:', err instanceof Error ? err.message : String(err))
      sseSend(res, { type: 'error', error: 'upstream_error' satisfies AiErrorCode })
    }
    sseEnd(res)
  } finally {
    finished = true
    clearTimeout(timer)
  }
}

/* ---------------- handler utama ---------------- */

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const cfg = getConfig()

  if (req.method === 'GET') {
    sendJson(res, 200, {
      available: cfg.mock || cfg.apiKey.length > 0,
      configured: cfg.apiKey.length > 0,
      mock: cfg.mock,
      model: cfg.mock ? 'mock' : cfg.model,
      limit: cfg.limit,
    })
    return
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    sendJson(res, 405, { error: 'method_not_allowed' })
    return
  }

  let body: unknown
  try {
    body = await readJsonBody(req)
  } catch {
    sendJson(res, 400, { error: 'invalid_request' })
    return
  }
  const payload = validatePayload(body)
  if (!payload) {
    sendJson(res, 400, { error: 'invalid_request' })
    return
  }

  let reading: Reading
  try {
    reading = buildReading({
      lang: payload.lang,
      seed: payload.seed,
      question: payload.question,
      category: payload.category,
      tone: payload.tone,
      spreadId: payload.spreadId,
      picks: payload.picks,
    })
  } catch {
    sendJson(res, 400, { error: 'invalid_request' })
    return
  }

  // Cache memori (gratis, tidak memotong kuota).
  const memKey = `${cfg.mock ? 'mock' : cfg.model}::${aiCacheKey(reading)}`
  const cached = cacheGet(memKey)
  if (cached) {
    startSse(res)
    sseSend(res, { type: 'done', reading: cached, model: cfg.mock ? 'mock' : cfg.model, cached: true })
    sseEnd(res)
    return
  }

  if (!cfg.mock && cfg.apiKey.length === 0) {
    sendJson(res, 503, { error: 'not_configured' })
    return
  }

  // Batas harian per IP (hanya untuk cache miss).
  const ip = clientIp(req)
  if (rateCount(ip) >= cfg.limit) {
    sendJson(res, 429, { error: 'rate_limited', limit: cfg.limit, resetAt: nextUtcMidnight() })
    return
  }
  rateIncrement(ip)

  startSse(res)
  if (cfg.mock) {
    await streamMock(res, reading)
    return
  }
  await streamFromDeepSeek(res, reading, cfg)
}

