import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { IconClose, IconSparkle } from './Icons'

/** Dialog Pengaturan: saat ini berisi sakelar opsional "Cerita AI". */
export function SettingsDialog() {
  const { t } = useT()
  const open = useGame((s) => s.settingsOpen)
  const aiEnabled = useGame((s) => s.aiEnabled)
  const aiStatus = useGame((s) => s.aiStatus)
  const setOpen = useGame((s) => s.setSettingsOpen)
  const toggleAi = useGame((s) => s.toggleAi)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (open && !dlg.open) {
      dlg.showModal()
      window.setTimeout(() => closeRef.current?.focus(), 30)
    } else if (!open && dlg.open) {
      dlg.close()
    }
  }, [open])

  const S = t.settings
  const ready = aiStatus === 'ready'
  const statusText =
    aiStatus === 'ready'
      ? S.aiStatusReady
      : aiStatus === 'checking'
        ? S.aiStatusChecking
        : aiStatus === 'no_key'
          ? S.aiStatusNoKey
          : S.aiStatusUnreachable

  return (
    <dialog
      ref={dialogRef}
      className="settings"
      aria-labelledby="settings-title"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === dialogRef.current) setOpen(false)
      }}
    >
      <div className="settings__panel">
        <header className="settings__head">
          <div>
            <h2 id="settings-title" className="settings__title">
              {S.title}
            </h2>
            <p className="settings__sub">{S.sub}</p>
          </div>
          <button ref={closeRef} type="button" className="iconbtn" onClick={() => setOpen(false)} aria-label={S.closeAria}>
            <IconClose />
          </button>
        </header>

        <div className="settings__body">
          <div className="setting">
            <div className="setting__text">
              <span id="ai-setting-label" className="setting__label">
                <IconSparkle className="setting__icon" />
                {S.aiLabel}
              </span>
              <span className="setting__desc">{S.aiDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={aiEnabled}
              aria-labelledby="ai-setting-label"
              className="switch"
              disabled={!ready && !aiEnabled}
              onClick={toggleAi}
            >
              <span className="switch__thumb" aria-hidden="true" />
            </button>
          </div>

          <p className="settings__status" data-state={aiStatus} role="status">
            <span className="settings__dot" aria-hidden="true" />
            <span>{statusText}</span>
          </p>
          <p className="settings__note">{S.aiPrivacy}</p>
        </div>
      </div>
    </dialog>
  )
}
