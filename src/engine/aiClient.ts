import type { CategoryId, SpreadId, ToneId } from '../data/game'
import type { Lang } from '../i18n/lang'
import { AI_DAILY_LIMIT_DEFAULT, type AiErrorCode, type AiReading, type AiStatus } from './ai'
import type { CardPick } from './reading'

/**
 * Sisi klien untuk "Cerita AI": cache localStorage, status server, dan pembaca SSE.
 * Semua panggilan ke DeepSeek lewat /api/reading (API key tidak pernah ada di browser).
 */

const CACHE_KEY = 'meja-ramal:ai-cache'
const CACHE_MAX = 24

interface CacheEntry {
  at: number
  reading: AiReading
}
type CacheMap = Record<string, CacheEntry>

function readCache(): CacheMap {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return {}
    const data = JSON.parse(raw) as CacheMap
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function writeCache(map: CacheMap): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(map))
  } catch {
    /* penyimpanan penuh / mode privat: abaikan */
  }
}

/** Kunci localStorage: model + kunci kanonik bacaan. */
export const aiStorageKey = (model: string, key: string): string => `${model || 'deepseek-chat'}::${key}`

export function loadAiCache(storageKey: string): AiReading | null {
  const hit = readCache()[storageKey]
  if (!hit || !hit.reading) return null
  const r = hit.reading
  if (typeof r.headline !== 'string' || typeof r.verdict !== 'string' || typeof r.thread !== 'string') return null
  if (!Array.isArray(r.positions) || r.positions.length === 0) return null
  if (!Array.isArray(r.actions) || r.actions.length === 0) return null
  return r
}

export function saveAiCache(storageKey: string, reading: AiReading): void {
  const map = readCache()
  map[storageKey] = { at: Date.now(), reading }
  const keys = Object.keys(map)
  if (keys.length > CACHE_MAX) {
    keys.sort((a, b) => (map[a]?.at ?? 0) - (map[b]?.at ?? 0))
    keys.slice(0, keys.length - CACHE_MAX).forEach((k) => delete map[k])
  }
  writeCache(map)
}

export async function fetchAiStatus(signal?: AbortSignal): Promise<AiStatus> {
  const res = await fetch('/api/reading', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  })
  if (!res.ok) throw new Error(`status ${res.status}`)
  const data = (await res.json()) as Partial<AiStatus>
  return {
    available: Boolean(data.available),
    configured: Boolean(data.configured),
    mock: Boolean(data.mock),
    model: typeof data.model === 'string' ? data.model : 'deepseek-chat',
    limit: typeof data.limit === 'number' && data.limit > 0 ? data.limit : AI_DAILY_LIMIT_DEFAULT,
  }
}

export interface AiRequest {
  lang: Lang
  seed: number
  question: string
  category: CategoryId
  tone: ToneId
  spreadId: SpreadId
  picks: CardPick[]
}

export interface AiStreamHandlers {
  onDelta: (text: string) => void
  onDone: (reading: AiReading, model: string, cached: boolean) => void
  onError: (code: AiErrorCode) => void
}

function errorFromStatus(status: number, body: { error?: string } | null): AiErrorCode {
  if (status === 429 || body?.error === 'rate_limited') return 'rate_limited'
  if (body?.error === 'not_configured') return 'not_configured'
  if (body?.error === 'invalid_request') return 'invalid_request'
  return 'upstream_error'
}

export async function streamAiReading(req: AiRequest, handlers: AiStreamHandlers, signal: AbortSignal): Promise<void> {
  let res: Response
  try {
    res = await fetch('/api/reading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(req),
      signal,
    })
  } catch {
    if (!signal.aborted) handlers.onError('network')
    return
  }

  if (!res.ok) {
    let body: { error?: string } | null = null
    try {
      body = (await res.json()) as { error?: string }
    } catch {
      /* abaikan */
    }
    if (!signal.aborted) handlers.onError(errorFromStatus(res.status, body))
    return
  }
  if (!res.body) {
    handlers.onError('network')
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let settled = false
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let nl: number
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim()
        buffer = buffer.slice(nl + 1)
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (!payload || payload === '[DONE]') continue
        let evt: { type?: string; text?: string; reading?: AiReading; model?: string; cached?: boolean; error?: AiErrorCode }
        try {
          evt = JSON.parse(payload)
        } catch {
          continue
        }
        if (evt.type === 'delta' && typeof evt.text === 'string') {
          handlers.onDelta(evt.text)
        } else if (evt.type === 'done' && evt.reading) {
          settled = true
          handlers.onDone(evt.reading, evt.model ?? 'deepseek-chat', Boolean(evt.cached))
        } else if (evt.type === 'error') {
          settled = true
          handlers.onError(evt.error ?? 'upstream_error')
        }
      }
    }
    if (!settled && !signal.aborted) handlers.onError('network')
  } catch {
    if (!settled && !signal.aborted) handlers.onError('network')
  } finally {
    try {
      reader.releaseLock()
    } catch {
      /* abaikan */
    }
  }
}
