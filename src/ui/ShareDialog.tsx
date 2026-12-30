import { useCallback, useEffect, useRef, useState } from 'react'
import type { Reading } from '../engine/reading'
import {
  SHARE_SIZES,
  canvasToPngBlob,
  copyShareLink,
  downloadBlob,
  renderShareCanvas,
  shareFileName,
  shareImageBlob,
  type ShareAiContent,
  type ShareFormat,
} from '../engine/share'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { IconClose, IconDownload, IconLink, IconShare, IconSparkle } from './Icons'

/**
 * Dialog pratinjau kartu bagikan:
 * pilih format (Story 9:16 / Feed 4:5) → pratinjau ter-render → unduh PNG / bagikan file / salin tautan.
 * Konten AI (headline + verdict) hanya dipakai saat Cerita AI sudah selesai & tervalidasi.
 */

interface ShareDialogProps {
  open: boolean
  reading: Reading
  ai: ShareAiContent | null
  onClose: () => void
}

interface Rendered {
  key: string
  url: string
  blob: Blob
  canvas: HTMLCanvasElement
}

const FORMAT_KEY = 'meja-ramal:share-format'
const CACHE_MAX = 6

function storedFormat(): ShareFormat {
  try {
    return localStorage.getItem(FORMAT_KEY) === 'feed' ? 'feed' : 'story'
  } catch {
    return 'story'
  }
}

export function ShareDialog({ open, reading, ai, onClose }: ShareDialogProps) {
  const { t } = useT()
  const C = t.shareCard
  const toastMsg = useGame((s) => s.toastMsg)
  const R = t.reading

  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const cacheRef = useRef<Map<string, Rendered>>(new Map())
  const [format, setFormat] = useState<ShareFormat>(storedFormat)
  const [rendered, setRendered] = useState<Rendered | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [working, setWorking] = useState(false)

  const aiKey = `${ai?.headline ?? ''}|${ai?.verdict ?? ''}`
  const key = `${reading.code}|${reading.createdAt}|${reading.spreadId}|${reading.lang}|${format}|${aiKey}`

  // Buka/tutup <dialog> native mengikuti prop `open`.
  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) {
      setCopied(false)
      dlg.showModal()
      window.setTimeout(() => closeRef.current?.focus(), 30)
    } else if (!open && dlg.open) {
      dlg.close()
    }
  }, [open])

  // Lepaskan object URL saat dialog ditutup permanen.
  useEffect(() => {
    const cache = cacheRef.current
    return () => {
      cache.forEach((item) => URL.revokeObjectURL(item.url))
      cache.clear()
    }
  }, [])

  // Render (atau ambil dari cache) pratinjau untuk bacaan + format + konten AI saat ini.
  useEffect(() => {
    if (!open) return
    const cache = cacheRef.current
    const hit = cache.get(key)
    if (hit) {
      setRendered(hit)
      setFailed(false)
      setBusy(false)
      return
    }
    let cancelled = false
    setBusy(true)
    setFailed(false)
    ;(async () => {
      try {
        const canvas = await renderShareCanvas(reading, { format, ai })
        const blob = await canvasToPngBlob(canvas)
        const url = URL.createObjectURL(blob)
        const entry: Rendered = { key, url, blob, canvas }
        cache.set(key, entry)
        while (cache.size > CACHE_MAX) {
          const oldestKey = cache.keys().next().value
          if (oldestKey === undefined) break
          const old = cache.get(oldestKey)
          if (old) URL.revokeObjectURL(old.url)
          cache.delete(oldestKey)
        }
        if (cancelled) return
        setRendered(entry)
      } catch {
        if (!cancelled) {
          setRendered(null)
          setFailed(true)
        }
      } finally {
        if (!cancelled) setBusy(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key])

  const chooseFormat = useCallback((next: ShareFormat) => {
    setFormat(next)
    try {
      localStorage.setItem(FORMAT_KEY, next)
    } catch {
      /* abaikan */
    }
  }, [])

  const ready = Boolean(rendered && rendered.key === key && !busy)

  const handleDownload = useCallback(() => {
    if (!rendered) return
    try {
      downloadBlob(rendered.blob, shareFileName(reading, format))
      toastMsg(R.toastSaved)
    } catch {
      toastMsg(R.toastSaveFailed)
    }
  }, [rendered, reading, format, toastMsg, R.toastSaved, R.toastSaveFailed])

  const handleShare = useCallback(async () => {
    if (!rendered || working) return
    setWorking(true)
    try {
      const res = await shareImageBlob(rendered.blob, shareFileName(reading, format), 'Meja Ramal')
      if (res === 'unsupported') toastMsg(C.shareUnavailable)
      else if (res === 'failed') toastMsg(R.toastSaveFailed)
    } finally {
      setWorking(false)
    }
  }, [rendered, working, reading, format, toastMsg, C.shareUnavailable, R.toastSaveFailed])

  const handleCopy = useCallback(async () => {
    const ok = await copyShareLink(reading)
    if (ok) {
      setCopied(true)
      toastMsg(R.toastCopied)
      window.setTimeout(() => setCopied(false), 2600)
    } else {
      toastMsg(R.toastCopyFailed)
    }
  }, [reading, toastMsg, R.toastCopied, R.toastCopyFailed])

  const size = SHARE_SIZES[format]
  const showImage = ready && rendered

  return (
    <dialog
      ref={dialogRef}
      className="sharedlg"
      aria-labelledby="sharedlg-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose()
      }}
    >
      <div className="sharedlg__panel">
        <header className="sharedlg__head">
          <div>
            <h2 id="sharedlg-title" className="sharedlg__title">
              {C.title}
            </h2>
            <p className="sharedlg__sub">{C.sub}</p>
          </div>
          <button ref={closeRef} type="button" className="iconbtn" onClick={onClose} aria-label={C.closeAria}>
            <IconClose />
          </button>
        </header>

        <div className="sharedlg__preview" data-format={format} aria-busy={busy || undefined}>
          {showImage ? (
            <img src={rendered.url} alt={C.previewAria} className="sharedlg__img" data-format={format} />
          ) : (
            <div className="sharedlg__loading" role="status">
              <IconSparkle className="sharedlg__spark" />
              <span>{failed ? R.toastSaveFailed : C.loading}</span>
              {!failed ? (
                <span className="ai-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
            </div>
          )}
        </div>

        <div className="sharedlg__controls">
          <div className="mode sharedlg__formats" role="group" aria-label={C.formatAria}>
            <button
              type="button"
              className="mode__btn"
              aria-pressed={format === 'story'}
              onClick={() => chooseFormat('story')}
            >
              {C.formatStory}
            </button>
            <button
              type="button"
              className="mode__btn"
              aria-pressed={format === 'feed'}
              onClick={() => chooseFormat('feed')}
            >
              {C.formatFeed}
            </button>
          </div>
          <p className="sharedlg__hint">
            {format === 'story' ? C.formatStoryHint : C.formatFeedHint} · {size.w}×{size.h}
          </p>
          <div className="sharedlg__actions">
            <button type="button" className="btn btn--primary" onClick={handleDownload} disabled={!showImage}>
              <IconDownload />
              <span>{C.download}</span>
            </button>
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => void handleShare()}
              disabled={!showImage || working}
            >
              <IconShare />
              <span>{C.share}</span>
            </button>
          </div>
          <button type="button" className="linkbtn sharedlg__copy" onClick={() => void handleCopy()}>
            <IconLink />
            <span>{copied ? C.copiedLink : C.copyLink}</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}
