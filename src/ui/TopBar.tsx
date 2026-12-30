import { categoryById, categorySample, spread } from '../data/game'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { IconArrowLeft, IconHistory, IconSettings, IconSoundOff, IconSoundOn } from './Icons'
import { LangToggle } from './LangToggle'

export function TopBar() {
  const { lang, t } = useT()
  const phase = useGame((s) => s.phase)
  const soundOn = useGame((s) => s.soundOn)
  const toggleSound = useGame((s) => s.toggleSound)
  const setHistoryOpen = useGame((s) => s.setHistoryOpen)
  const setSettingsOpen = useGame((s) => s.setSettingsOpen)
  const aiEnabled = useGame((s) => s.aiEnabled)
  const backToMenu = useGame((s) => s.backToMenu)
  const formQuestion = useGame((s) => s.question)
  const category = useGame((s) => s.category)
  const spreadId = useGame((s) => s.spreadId)
  const historyCount = useGame((s) => s.history.length)

  if (phase === 'loading' || phase === 'reading') return null

  const isMenu = phase === 'menu'
  const shownQuestion = formQuestion.trim() || categorySample(category, lang)
  const spreadName = spread(spreadId, lang).name
  const catLabel = category !== 'umum' ? categoryById(category, lang).label : null

  return (
    <header className="topbar">
      {!isMenu ? (
        <div className="topbar__context">
          <button className="iconbtn" onClick={backToMenu} aria-label={t.topbar.backAria} title={t.topbar.backTitle}>
            <IconArrowLeft />
          </button>
          <div className="topbar__q">
            <span className="topbar__q-label">
              {spreadName}
              {catLabel ? <span> · {catLabel}</span> : null}
            </span>
            <span className="topbar__q-text">“{shownQuestion}”</span>
          </div>
        </div>
      ) : (
        <div className="topbar__spacer" aria-hidden="true" />
      )}

      <div className="topbar__actions">
        <LangToggle />
        <button
          className="iconbtn"
          onClick={() => setSettingsOpen(true)}
          aria-label={t.topbar.settingsAria}
          title={t.topbar.settingsTitle}
        >
          <IconSettings />
          {aiEnabled && <span className="iconbtn__dot" aria-hidden="true" />}
        </button>
        <button
          className="iconbtn"
          onClick={() => setHistoryOpen(true)}
          aria-label={t.topbar.historyAria(historyCount)}
          title={t.topbar.historyTitle}
        >
          <IconHistory />
          {historyCount > 0 && <span className="iconbtn__dot" aria-hidden="true" />}
        </button>
        <button
          className="iconbtn"
          onClick={toggleSound}
          aria-label={soundOn ? t.topbar.soundOnAria : t.topbar.soundOffAria}
          aria-pressed={soundOn}
          title={soundOn ? t.topbar.soundOnTitle : t.topbar.soundOffTitle}
        >
          {soundOn ? <IconSoundOn /> : <IconSoundOff />}
        </button>
      </div>
    </header>
  )
}
