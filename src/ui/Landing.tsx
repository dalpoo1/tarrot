import type { CSSProperties, FormEvent } from 'react'
import { categories, spread, spreadList, toneById, tones } from '../data/game'
import { useT } from '../i18n/useT'
import { useGame } from '../store/game'
import { BrandMark, IconClose, IconDice, IconShuffle, IconSparkle, IconSun, SpreadGlyph } from './Icons'

export function Landing() {
  const { lang, t } = useT()
  const tone = useGame((s) => s.tone)
  const spreadId = useGame((s) => s.spreadId)
  const category = useGame((s) => s.category)
  const question = useGame((s) => s.question)
  const setTone = useGame((s) => s.setTone)
  const setSpread = useGame((s) => s.setSpread)
  const setCategory = useGame((s) => s.setCategory)
  const setQuestion = useGame((s) => s.setQuestion)
  const pickSampleQuestion = useGame((s) => s.pickSampleQuestion)
  const startReading = useGame((s) => s.startReading)
  const startDaily = useGame((s) => s.startDaily)

  const allTones = tones(lang)
  const standardTones = allTones.filter((item) => !item.special)
  const specialTone = allTones.find((item) => item.special) ?? null
  const standardIndex = Math.max(0, standardTones.findIndex((item) => item.id === tone))
  const specialActive = Boolean(specialTone && tone === specialTone.id)
  const spreadInfo = spread(spreadId, lang)
  const activeTone = toneById(tone, lang)
  const toneVars = { '--tone-a': activeTone.accent.a, '--tone-b': activeTone.accent.b } as CSSProperties

  const submit = (e: FormEvent) => {
    e.preventDefault()
    startReading()
  }

  return (
    <div className="landing">
      <div className="landing__inner">
        <div className="landing__hero">
          <p className="landing__kicker">
            <BrandMark className="landing__kicker-mark" />
            <span>{t.landing.kicker}</span>
          </p>
          <h1 className="landing__title">Meja Ramal</h1>
          <p className="landing__tagline">{t.landing.tagline}</p>
        </div>

        <form className="sheet" onSubmit={submit} aria-label={t.landing.formAria}>
          <fieldset className="field">
            <legend className="field__legend">{t.landing.legendQuestion}</legend>
            <div className="chips" role="group" aria-label={t.landing.topicsAria}>
              {categories(lang).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="chip"
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className={question ? 'ask ask--clear' : 'ask'}>
              <input
                id="question"
                className="ask__input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.landing.questionPlaceholder}
                maxLength={140}
                autoComplete="off"
                enterKeyHint="go"
                aria-label={t.landing.questionAria}
              />
              <button
                type="button"
                className="ask__dice"
                onClick={pickSampleQuestion}
                aria-label={t.landing.randomQuestionAria}
                title={t.landing.randomQuestionTitle}
              >
                <IconDice />
              </button>
              {question && (
                <button
                  type="button"
                  className="ask__clear"
                  onClick={() => setQuestion('')}
                  aria-label={t.landing.clearQuestionAria}
                >
                  <IconClose />
                </button>
              )}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field__legend">{t.landing.legendSpread}</legend>
            <div className="spreads">
              {spreadList(lang).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="spread"
                  aria-pressed={spreadId === s.id}
                  onClick={() => setSpread(s.id)}
                >
                  <SpreadGlyph count={s.pickCount} className="spread__glyph" />
                  <span className="spread__name">{s.name}</span>
                  <span className="spread__kicker">{s.kicker}</span>
                </button>
              ))}
            </div>
            <p className="field__hint" aria-live="polite">
              {spreadInfo.tagline}
            </p>
          </fieldset>

          <fieldset className="field">
            <legend className="field__legend">{t.landing.legendTone}</legend>
            <div className="tonepick">
              <div
                className="tones"
                data-special={specialActive || undefined}
                style={{ '--tone-i': standardIndex } as CSSProperties}
              >
                <span className="tones__thumb" aria-hidden="true" />
                {standardTones.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="tone"
                    aria-pressed={tone === item.id}
                    onClick={() => setTone(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {specialTone ? (
                <button
                  type="button"
                  className="tone-special"
                  aria-pressed={specialActive}
                  onClick={() => setTone(specialTone.id)}
                  style={
                    { '--tone-a': specialTone.accent.a, '--tone-b': specialTone.accent.b } as CSSProperties
                  }
                >
                  <IconSparkle className="tone-special__spark" />
                  <span className="tone-special__name">{specialTone.label}</span>
                  <span className="tone-special__tag">{t.landing.specialTag}</span>
                </button>
              ) : null}
            </div>
            <p
              className="field__hint tonehint"
              data-special={specialActive || undefined}
              style={toneVars}
              aria-live="polite"
            >
              <span className="tonehint__desc">{activeTone.desc}</span>
              <span className="tonehint__sample">“{activeTone.sample}”</span>
            </p>
          </fieldset>

          <div className="sheet__actions">
            <button type="submit" className="btn btn--primary btn--lg">
              <IconShuffle />
              <span>{t.landing.shuffleCta}</span>
            </button>
            <button type="button" className="btn btn--quiet" onClick={startDaily}>
              <IconSun />
              <span>{t.landing.dailyCta}</span>
            </button>
          </div>
          <p className="sheet__note">{t.landing.note}</p>
        </form>
      </div>
    </div>
  )
}
