import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { cardImage, SUIT_NAME } from '../data/cards'
import { spread, toneById } from '../data/game'
import { aiCacheKey } from '../engine/ai'
import { keywordsOf, meaningOf, type Band } from '../engine/reading'
import { copyShareLink } from '../engine/share'
import { STRINGS } from '../i18n/strings'
import { useGame } from '../store/game'
import { IconClose, IconDownload, IconLink, IconShuffle, IconSparkle, IconTarget } from './Icons'
import { LangToggle } from './LangToggle'
import { ShareDialog } from './ShareDialog'

const VIBE_COLOR: Record<Band, string> = {
  cerah: '#8fd6b8',
  hangat: '#e7b75f',
  dinamis: '#c3b0f7',
  waspada: '#f0a35e',
  badai: '#ef8267',
}

/** Garis-garis tipis sementara saat AI masih menulis satu segmen. */
function Pending({ label }: { label: string }) {
  return (
    <div className="pending" role="status" aria-label={label}>
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
    </div>
  )
}

export function ReadingPanel() {
  const reading = useGame((s) => s.reading)
  const focusedSlot = useGame((s) => s.focusedSlot)
  const focusSlot = useGame((s) => s.focusSlot)
  const restartSame = useGame((s) => s.restartSame)
  const backToMenu = useGame((s) => s.backToMenu)
  const toastMsg = useGame((s) => s.toastMsg)
  const fromShare = useGame((s) => s.fromShare)
  const ai = useGame((s) => s.ai)
  const aiEnabled = useGame((s) => s.aiEnabled)
  const aiStatus = useGame((s) => s.aiStatus)
  const retryAi = useGame((s) => s.retryAi)

  const headRef = useRef<HTMLHeadingElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [compact, setCompact] = useState(false)

  const readingKey = reading ? `${reading.code}-${reading.createdAt}-${reading.spreadId}` : ''

  useEffect(() => {
    if (!reading) return
    headRef.current?.focus({ preventScroll: true })
    scrollRef.current?.scrollTo({ top: 0 })
    setCopied(false)
    setCompact(false)
    setShareOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readingKey])

  if (!reading) return null

  const lang = reading.lang
  const R = STRINGS[lang].reading
  const spreadInfo = spread(reading.spreadId, lang)
  const tone = toneById(reading.tone, lang)
  const dominantLabel = reading.dominant === 'campuran' ? R.dominantMixed : SUIT_NAME[lang][reading.dominant]

  // Status "Cerita AI" untuk bacaan yang sedang ditampilkan.
  const currentAi = ai && ai.key === aiCacheKey(reading) ? ai : null
  const showAi = Boolean(
    aiEnabled && currentAi && (currentAi.status === 'loading' || currentAi.status === 'streaming' || currentAi.status === 'done'),
  )
  const aiBusy = showAi && (currentAi?.status === 'loading' || currentAi?.status === 'streaming')
  const aiDone = showAi && currentAi?.status === 'done'
  const aiLoading = showAi && currentAi?.status === 'loading'
  const aiStreaming = showAi && currentAi?.status === 'streaming'
  const aiError = aiEnabled && currentAi?.status === 'error' ? currentAi : null
  const aiNoKey = aiEnabled && aiStatus === 'no_key' && !currentAi
  const aiHeadline = showAi && currentAi?.headline?.trim() ? currentAi.headline.trim() : ''
  const aiVerdict = showAi && currentAi?.verdict?.trim() ? currentAi.verdict.trim() : ''
  const verdictText = aiVerdict || reading.verdict
  // Konten AI untuk kartu bagikan hanya dipakai setelah Cerita AI selesai & tervalidasi.
  const shareAi = aiDone && currentAi ? { headline: currentAi.headline, verdict: currentAi.verdict } : null

  // Segmen offline selalu tersedia; saat AI aktif, isi segmen diganti versi AI per bagian.
  const offlinePosition = (i: number) => reading.sections.find((s) => s.kind === 'position' && s.cardIndex === i)
  const threadSection = reading.sections.find((s) => s.kind === 'thread')
  const actionSection = reading.sections.find((s) => s.kind === 'action')
  const aiPositions = showAi && currentAi ? currentAi.positions : []
  const aiThread = showAi && currentAi ? currentAi.thread : ''
  const aiActions = showAi && currentAi ? currentAi.actions : []

  const threadTitle = threadSection?.title ?? R.sectionThread
  const actionTitle = actionSection?.title ?? R.aiAdviceLabel
  const threadBody = showAi ? aiThread : threadSection?.body ?? ''
  const threadPending = showAi && aiBusy && !aiThread
  const actionItems = showAi ? aiActions : actionSection?.body ? [actionSection.body] : []
  const actionPending = showAi && aiBusy && actionItems.length === 0

  const handleCopy = async () => {
    const ok = await copyShareLink(reading)
    if (ok) {
      setCopied(true)
      toastMsg(R.toastCopied)
      window.setTimeout(() => setCopied(false), 2600)
    } else {
      toastMsg(R.toastCopyFailed)
    }
  }

  return (
    <>
    <aside
      className="reading"
      aria-labelledby="reading-title"
      style={
        {
          '--score': reading.vibe.score,
          '--vibe': VIBE_COLOR[reading.vibe.band],
          '--tone-a': tone.accent.a,
          '--tone-b': tone.accent.b,
        } as CSSProperties
      }
    >
      <header className="reading__head">
        <div className="reading__meta">
          <span className="badge badge--tone">{R.toneBadge(tone.label)}</span>
          <span className="reading__code">{R.codeLabel(reading.code)}</span>
          <LangToggle />
        </div>
        <h2 ref={headRef} tabIndex={-1} id="reading-title" className="reading__title">
          {spreadInfo.title}
        </h2>
        <p className="reading__question">
          <span className="reading__question-mark" aria-hidden="true">
            “
          </span>
          {reading.question}
          <span className="reading__question-mark" aria-hidden="true">
            ”
          </span>
        </p>
        {fromShare ? <p className="reading__shared">{R.fromShare}</p> : null}
      </header>

      <div className="reading__scroll" ref={scrollRef}>
        <section className="verdict" aria-label={R.verdictAria}>
          {aiHeadline ? <p className="verdict__headline">{aiHeadline}</p> : null}
          <h3 className="section-title">{R.verdictAria}</h3>
          <p className="verdict__text">{verdictText}</p>

          <div className="vibe">
            <div className="vibe__head">
              <span className="vibe__label">{R.energyLabel}</span>
              <span className="vibe__band">{reading.vibe.label}</span>
            </div>
            <div className="vibe__row">
              <div
                className="vibe__track"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={reading.vibe.score}
                aria-label={R.energyMeterAria}
              >
                <span className="vibe__fill" />
              </div>
              <span className="vibe__score">
                {reading.vibe.score}
                <small>/100</small>
              </span>
            </div>
            <p className="vibe__note">{reading.vibe.note}</p>
          </div>

          <details className="fold extra">
            <summary>{R.extraLabel}</summary>
            <dl className="fate">
              <div className="fate__item">
                <dt>{R.luckyNumber}</dt>
                <dd>{reading.lucky.number}</dd>
              </div>
              <div className="fate__item">
                <dt>{R.luckyColor}</dt>
                <dd>
                  <i className="swatch" style={{ background: reading.lucky.color.hex }} aria-hidden="true" />
                  {reading.lucky.color.name}
                </dd>
              </div>
              <div className="fate__item">
                <dt>{R.dominantCard}</dt>
                <dd>{dominantLabel}</dd>
              </div>
            </dl>
          </details>
        </section>

        <section className="narrative" aria-label={R.threadAria} aria-busy={aiBusy || undefined}>
          <div className="narrative__head">
            <h3 className="section-title section-title--row">
              <span>{R.sectionFlow}</span>
              {showAi ? (
                <span className="badge badge--ai" title={R.aiBadgeLabel}>
                  <IconSparkle aria-hidden="true" />
                  AI
                </span>
              ) : null}
            </h3>
            <div className="mode" role="group" aria-label={R.modeAria}>
              <button
                type="button"
                className="mode__btn"
                aria-pressed={!compact}
                onClick={() => setCompact(false)}
              >
                {R.modeFull}
              </button>
              <button type="button" className="mode__btn" aria-pressed={compact} onClick={() => setCompact(true)}>
                {R.modeShort}
              </button>
            </div>
          </div>

          {aiLoading ? (
            <div className="ai-loading" role="status">
              <p className="ai-loading__title">
                <IconSparkle className="ai-spark" aria-hidden="true" />
                <span>{R.aiThinking}</span>
                <span className="ai-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </p>
              <p className="ai-loading__hint">{R.aiThinkingHint}</p>
            </div>
          ) : (
            <ol className="flow">
              {reading.cards.map((c, i) => {
                const focused = focusedSlot === i
                const name = c.card.text[lang].name
                const offline = offlinePosition(i)
                const aiBody = aiPositions[i] ?? ''
                const body = showAi ? aiBody : offline?.body ?? ''
                const pending = showAi && aiBusy && !aiBody
                return (
                  <li key={c.card.id} className="flow__item">
                    <article className="cardrow" data-focused={focused || undefined}>
                      <button
                        type="button"
                        className="cardrow__thumb"
                        onClick={() => focusSlot(i)}
                        aria-pressed={focused}
                        aria-label={focused ? R.highlightOnAria(name) : R.highlightOffAria(name)}
                        title={focused ? R.highlightOnTitle : R.highlightOffTitle}
                      >
                        <img
                          src={cardImage(c.card.id)}
                          alt=""
                          loading="lazy"
                          width={140}
                          height={225}
                          className={c.reversed ? 'is-rev' : undefined}
                        />
                        <span className="cardrow__thumb-ico" aria-hidden="true">
                          {focused ? <IconClose /> : <IconTarget />}
                        </span>
                      </button>
                      <div className="cardrow__body">
                        <div className="cardrow__top">
                          <span className="cardrow__pos">
                            {i + 1} · {c.position}
                          </span>
                          <span
                            className="badge badge--orient"
                            data-orient={c.reversed ? 'rev' : 'up'}
                            title={c.reversed ? R.revHint : R.upHint}
                          >
                            {c.reversed ? R.orientRev : R.orientUp}
                          </span>
                        </div>
                        <h4 className="cardrow__name">{name}</h4>
                        <ul className="kw">
                          {keywordsOf(c.card, c.reversed, lang).map((k) => (
                            <li key={k}>{k}</li>
                          ))}
                        </ul>
                        {pending ? (
                          <Pending label={R.aiWriting} />
                        ) : (
                          <p className="cardrow__reading">{body}</p>
                        )}
                        <details className="fold cardrow__base">
                          <summary>{R.baseMeaning}</summary>
                          <p className="cardrow__meaning">{meaningOf(c.card, c.reversed, lang)}</p>
                        </details>
                      </div>
                    </article>
                  </li>
                )
              })}

              {!compact ? (
                <li className="flow__item">
                  <article className="segment segment--thread">
                    <h4 className="segment__title">
                      <span className="segment__no" aria-hidden="true">
                        {reading.cards.length + 1}
                      </span>
                      {threadTitle}
                    </h4>
                    {threadPending ? (
                      <Pending label={R.aiWriting} />
                    ) : (
                      <p className="segment__body">{threadBody}</p>
                    )}
                  </article>
                </li>
              ) : null}

              <li className="flow__item">
                <article className="narrative__advice segment--action">
                  <span className="narrative__advice-label">
                    <span className="segment__no" aria-hidden="true">
                      {reading.cards.length + (compact ? 1 : 2)}
                    </span>
                    {actionTitle}
                  </span>
                  {actionPending ? (
                    <Pending label={R.aiWriting} />
                  ) : actionItems.length > 1 ? (
                    <ul className="action-list">
                      {actionItems.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>{actionItems[0] ?? ''}</p>
                  )}
                </article>
              </li>
            </ol>
          )}

          {aiStreaming ? (
            <p className="ai-progress" role="status">
              <span>{R.aiWriting}</span>
              <span className="ai-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </p>
          ) : null}

          {aiError || aiNoKey ? (
            <div className="ai-note" role="status">
              <span>{aiError?.error === 'rate_limited' ? R.aiRateLimited : R.aiFailed}</span>
              {aiError?.error !== 'rate_limited' ? (
                <button type="button" className="ai-note__btn" onClick={retryAi}>
                  {R.aiRetry}
                </button>
              ) : null}
            </div>
          ) : null}
        </section>

        {!compact ? (
          <details className="fold glossary">
            <summary>{R.glossaryTitle}</summary>
            <dl className="glossary__list">
              <div>
                <dt>{R.orientRev}</dt>
                <dd>{R.glossaryRev}</dd>
              </div>
              <div>
                <dt>{R.energyLabel}</dt>
                <dd>{R.glossaryEnergy}</dd>
              </div>
              <div>
                <dt>{R.dominantCard}</dt>
                <dd>{R.glossaryDominant}</dd>
              </div>
            </dl>
          </details>
        ) : null}

        <p className="reading__disclaimer">{R.disclaimer}</p>
        {aiDone && currentAi ? <p className="ai-credit">{R.aiCredit}</p> : null}
      </div>

      <footer className="reading__foot">
        <div className="reading__foot-row">
          <button type="button" className="btn btn--primary" onClick={restartSame}>
            <IconShuffle />
            <span>{R.shuffleAgain}</span>
          </button>
          <button type="button" className="btn btn--outline" onClick={() => setShareOpen(true)}>
            <IconDownload />
            <span>{R.saveCard}</span>
          </button>
        </div>
        <div className="reading__foot-links">
          <button type="button" className="linkbtn" onClick={handleCopy}>
            <IconLink />
            <span>{copied ? R.copiedLink : R.copyLink}</span>
          </button>
          <span className="dot-sep" aria-hidden="true">
            ·
          </span>
          <button type="button" className="linkbtn" onClick={backToMenu}>
            {R.newReading}
          </button>
        </div>
      </footer>
    </aside>
    <ShareDialog open={shareOpen} reading={reading} ai={shareAi} onClose={() => setShareOpen(false)} />
    </>
  )
}
