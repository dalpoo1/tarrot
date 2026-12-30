import { LANGS, LANG_NAME, LANG_SHORT } from '../i18n/lang'
import { STRINGS } from '../i18n/strings'
import { useGame } from '../store/game'

/** Pengalih bahasa dua tombol: EN | ID. */
export function LangToggle() {
  const lang = useGame((s) => s.lang)
  const setLang = useGame((s) => s.setLang)
  return (
    <div className="langtoggle" role="group" aria-label={STRINGS[lang].topbar.langToggleAria}>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          className="langtoggle__btn"
          aria-pressed={lang === code}
          aria-label={LANG_NAME[code]}
          lang={code}
          onClick={() => setLang(code)}
        >
          {LANG_SHORT[code]}
        </button>
      ))}
    </div>
  )
}
