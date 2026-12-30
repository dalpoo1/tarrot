import { STRINGS } from '../i18n/strings'
import { useGame } from '../store/game'
import { BrandMark } from './Icons'

export function Toast() {
  const toast = useGame((s) => s.toast)
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toast ? (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      ) : null}
    </div>
  )
}

export function Curtain() {
  const phase = useGame((s) => s.phase)
  const lang = useGame((s) => s.lang)
  const open = phase !== 'loading'
  return (
    <div className="curtain" data-open={open || undefined} aria-hidden={open || undefined}>
      <div className="curtain__inner">
        <BrandMark className="curtain__mark" />
        <p className="curtain__brand">Meja Ramal</p>
        <p className="curtain__status" role="status">
          {STRINGS[lang].curtain.status}
        </p>
        <span className="curtain__bar" aria-hidden="true">
          <i />
        </span>
      </div>
    </div>
  )
}
