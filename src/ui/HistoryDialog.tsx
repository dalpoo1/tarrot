import { useEffect, useMemo, useRef, useState } from 'react'
import { CARD_BY_ID, cardText } from '../data/cards'
import { localizedQuestion, spread, toneById } from '../data/game'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { IconClose, IconMoon } from './Icons'

export function HistoryDialog() {
  const { lang, t } = useT()
  const open = useGame((s) => s.historyOpen)
  const history = useGame((s) => s.history)
  const setOpen = useGame((s) => s.setHistoryOpen)
  const openEntry = useGame((s) => s.openHistoryEntry)
  const clearHistory = useGame((s) => s.clearHistory)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [lang],
  )

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) {
      setConfirmClear(false)
      dlg.showModal()
      window.setTimeout(() => closeRef.current?.focus(), 30)
    } else if (!open && dlg.open) {
      dlg.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="history"
      aria-labelledby="history-title"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === dialogRef.current) setOpen(false)
      }}
    >
      <div className="history__panel">
        <header className="history__head">
          <div>
            <h2 id="history-title" className="history__title">
              {t.topbar.historyTitle}
            </h2>
            <p className="history__sub">{t.history.sub}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="iconbtn"
            onClick={() => setOpen(false)}
            aria-label={t.history.closeAria}
          >
            <IconClose />
          </button>
        </header>

        {history.length === 0 ? (
          <div className="history__empty">
            <IconMoon />
            <p>{t.history.emptyTitle}</p>
            <span>{t.history.emptySub}</span>
          </div>
        ) : (
          <ul className="history__list">
            {history.map((h) => {
              const spreadName = spread(h.spreadId, lang).name
              const toneLabel = toneById(h.tone, lang).label
              const question = localizedQuestion(h.question, h.category, lang)
              return (
                <li key={h.id}>
                  <button type="button" className="history__item" onClick={() => openEntry(h.id)}>
                    <span className="history__date">
                      {fmt.format(new Date(h.createdAt))} · {spreadName} · {t.reading.toneBadge(toneLabel)}
                    </span>
                    <span className="history__q">“{question}”</span>
                    <span className="history__cards">
                      {h.picks
                        .map((p) => (CARD_BY_ID[p.cardId] ? cardText(CARD_BY_ID[p.cardId], lang).name : null))
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {history.length > 0 && (
          <footer className="history__foot">
            <button
              type="button"
              className="linkbtn linkbtn--danger"
              onClick={() => {
                if (confirmClear) {
                  clearHistory()
                  setConfirmClear(false)
                } else {
                  setConfirmClear(true)
                }
              }}
            >
              {confirmClear ? t.history.clearConfirm : t.history.clear}
            </button>
          </footer>
        )}
      </div>
    </dialog>
  )
}
