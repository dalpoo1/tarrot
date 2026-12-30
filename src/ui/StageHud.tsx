import { spread } from '../data/game'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { IconDice } from './Icons'

export function StageHud() {
  const { lang, t } = useT()
  const phase = useGame((s) => s.phase)
  const spreadId = useGame((s) => s.spreadId)
  const pickedCount = useGame((s) => s.picked.length)
  const revealed = useGame((s) => s.revealed)
  const offerCount = useGame((s) => s.offer.length)
  const pickRandom = useGame((s) => s.pickRandom)
  const spreadInfo = spread(spreadId, lang)
  const remaining = spreadInfo.pickCount - pickedCount
  const canPick = phase === 'pick' && offerCount > 0 && remaining > 0
  const hud = t.hud

  let title = ''
  let hint = ''
  let busy = false

  if (phase === 'shuffle') {
    title = hud.shuffleTitle
    hint = hud.shuffleHint
    busy = true
  } else if (phase === 'pick') {
    if (pickedCount === 0) {
      title = spreadInfo.pickCount === 1 ? hud.pickOne : hud.pickN(spreadInfo.pickCount)
      hint = hud.pickFirstHint
    } else if (remaining > 0 && offerCount === 0) {
      title = hud.pickingNextTitle
      hint = hud.pickingNextHint
      busy = true
    } else if (remaining > 0) {
      title = remaining === 1 ? hud.pickAgainOne : hud.pickAgainN(remaining)
      hint = hud.pickingNextHint
    } else {
      title = hud.savingTitle
      hint = hud.savingHint
      busy = true
    }
  } else if (phase === 'reveal') {
    title = pickedCount > 1 ? hud.revealMany(Math.min(revealed + 1, pickedCount), pickedCount) : hud.revealOne
    hint = ''
    busy = true
  }

  return (
    <div className="hud" role="status" aria-live="polite">
      <div className="hud__bar">
        <div className="hud__text">
          <p className="hud__title">
            <span>{title}</span>
            {busy && (
              <span className="hud__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
          </p>
          {hint ? <p className="hud__hint">{hint}</p> : null}
        </div>
        {canPick && (
          <button
            type="button"
            className="hud__btn"
            onClick={pickRandom}
            aria-label={hud.randomAria}
            title={hud.randomTitle}
          >
            <IconDice />
            <span>{hud.randomBtn}</span>
          </button>
        )}
        {phase !== 'shuffle' && (
          <ol className="pips" aria-label={hud.pipsAria(pickedCount, spreadInfo.pickCount)}>
            {Array.from({ length: spreadInfo.pickCount }).map((_, i) => (
              <li key={i} className="pip" data-on={i < pickedCount ? 'true' : undefined} />
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
