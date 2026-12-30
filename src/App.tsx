import { useEffect } from 'react'
import { attachAudioUnlock } from './audio/sound'
import Scene from './three/Scene'
import { STRINGS } from './i18n/strings'
import { useGame } from './store/game'
import { Curtain, Toast } from './ui/Chrome'
import { HistoryDialog } from './ui/HistoryDialog'
import { Landing } from './ui/Landing'
import { ReadingPanel } from './ui/ReadingPanel'
import { SettingsDialog } from './ui/SettingsDialog'
import { StageHud } from './ui/StageHud'
import { TopBar } from './ui/TopBar'

export default function App() {
  const phase = useGame((s) => s.phase)
  const lang = useGame((s) => s.lang)
  const boot = useGame((s) => s.boot)

  useEffect(() => {
    boot()
  }, [boot])

  // Buka kunci audio pada gestur paling awal (pointerdown/keydown), bukan menunggu submit form.
  useEffect(() => attachAudioUnlock(), [])

  // Selaraskan bahasa dokumen dengan pilihan pemain.
  useEffect(() => {
    const t = STRINGS[lang]
    document.documentElement.lang = lang
    document.title = t.pageTitle
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', t.pageDesc)
  }, [lang])

  const playing = phase === 'shuffle' || phase === 'pick' || phase === 'reveal'

  return (
    <div className="app" data-phase={phase}>
      <div className="app__backdrop" aria-hidden="true" />
      <div className="stage">
        <Scene />
      </div>
      <div className="ui">
        <TopBar />
        {phase === 'menu' && <Landing />}
        {playing && <StageHud />}
        {phase === 'reading' && <ReadingPanel />}
        <HistoryDialog />
        <SettingsDialog />
        <Toast />
      </div>
      <Curtain />
    </div>
  )
}
