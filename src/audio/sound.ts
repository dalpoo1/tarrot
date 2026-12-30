/**
 * Suara Meja Ramal disintesis sepenuhnya dengan Web Audio API (tanpa berkas audio).
 * Musik latar: progresi pad hangat yang berganti pelan (Am9 – Fmaj7 – Dm9 – Em7) dengan
 * melodi "kotak musik" yang jarang-jarang, berjalan santai di tangga A minor, dan
 * ruang gema yang lembut — suasana misterius yang tetap nyaman didengar lama.
 *
 * Catatan keandalan:
 * - AudioContext dibuat/di-resume pada gestur pengguna paling awal (pointerdown/keydown,
 *   lihat `primeAudioOnFirstGesture`), bukan hanya di handler submit form.
 * - Penjadwal musik digerakkan oleh jam nyata dan hanya menjadwalkan nada ketika
 *   AudioContext benar-benar berstatus "running", sehingga tidak ada tumpukan nada
 *   atau keheningan panjang bila browser sempat menangguhkan audio.
 */

type Maybe<T> = T | null

const PENTA = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]

/** Empat akor untuk musik latar: Am(add9), Fmaj7, Dm9, Em7. */
const CHORDS: number[][] = [
  [110.0, 164.81, 246.94, 261.63, 329.63],
  [87.31, 130.81, 220.0, 261.63, 329.63],
  [146.83, 174.61, 220.0, 261.63, 329.63],
  [82.41, 123.47, 196.0, 246.94, 293.66],
]
const CHORD_BELLS = [220.0, 174.61, 146.83, 164.81]

/** Tangga A minor dari A3 sampai D5, untuk melodi kotak musik. */
const SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33]

const BAR_SECONDS = 8.2
const MASTER_LEVEL = 0.85

class SoundEngine {
  private ctx: Maybe<AudioContext> = null
  private master: Maybe<GainNode> = null
  private noise: Maybe<AudioBuffer> = null
  private muted = false
  private ambientStarted = false
  private unlocked = false

  get isMuted(): boolean {
    return this.muted
  }

  /**
   * Dipanggil dari gestur pengguna (pointerdown/keydown/klik). Aman dipanggil berkali-kali.
   * Membuat AudioContext bila belum ada, lalu memastikan statusnya "running".
   * Musik latar TIDAK dimulai di sini — panggil `startMusic()` saat bacaan dimulai.
   */
  unlock(): void {
    if (typeof window === 'undefined') return
    this.unlocked = true
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      try {
        this.ctx = new Ctor()
      } catch {
        return
      }
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : MASTER_LEVEL
      this.master.connect(this.ctx.destination)
      this.noise = this.makeNoise(this.ctx, 2)
    }
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => undefined)
    }
  }

  /** Mulai (atau lanjutkan) musik latar. Memanggil `unlock()` lebih dulu. */
  startMusic(): void {
    this.unlock()
    if (!this.ctx || !this.master || this.ambientStarted) return
    this.startAmbient()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (!this.ctx || !this.master) return
    this.master.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL, this.ctx.currentTime, 0.06)
  }

  /* ---------------- primitif bunyi ---------------- */

  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    return buf
  }

  private tone(opts: {
    freq: number
    type?: OscillatorType
    gain?: number
    attack?: number
    decay: number
    when?: number
    detune?: number
    bus?: AudioNode
  }): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const t0 = ctx.currentTime + (opts.when ?? 0)
    const osc = ctx.createOscillator()
    osc.type = opts.type ?? 'sine'
    osc.frequency.setValueAtTime(opts.freq, t0)
    if (opts.detune) osc.detune.setValueAtTime(opts.detune, t0)
    const g = ctx.createGain()
    const peak = opts.gain ?? 0.08
    const attack = opts.attack ?? 0.008
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + opts.decay)
    osc.connect(g)
    g.connect(opts.bus ?? this.master)
    osc.start(t0)
    osc.stop(t0 + attack + opts.decay + 0.05)
  }

  private whoosh(opts: { from: number; to: number; duration: number; gain?: number; q?: number; when?: number }): void {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.noise) return
    const t0 = ctx.currentTime + (opts.when ?? 0)
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = opts.q ?? 0.9
    bp.frequency.setValueAtTime(opts.from, t0)
    bp.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.duration)
    const g = ctx.createGain()
    const peak = opts.gain ?? 0.06
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(peak, t0 + opts.duration * 0.35)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration)
    src.connect(bp)
    bp.connect(g)
    g.connect(this.master)
    src.start(t0)
    src.stop(t0 + opts.duration + 0.05)
  }

  /* ---------------- musik latar ---------------- */

  private startAmbient(): void {
    const ctx = this.ctx
    if (!ctx || !this.master || this.ambientStarted) return
    this.ambientStarted = true
    const start = ctx.currentTime

    // Bus musik latar dengan fade-in singkat (2 detik) supaya langsung terdengar.
    const bus = ctx.createGain()
    bus.gain.setValueAtTime(0.0001, start)
    bus.gain.linearRampToValueAtTime(0.9, start + 2.0)
    bus.connect(this.master)

    // Gema: delay dengan umpan balik yang disaring supaya ekornya gelap dan hangat.
    const delay = ctx.createDelay(1.5)
    delay.delayTime.value = 0.46
    const feedback = ctx.createGain()
    feedback.gain.value = 0.36
    const feedbackFilter = ctx.createBiquadFilter()
    feedbackFilter.type = 'lowpass'
    feedbackFilter.frequency.value = 1500
    delay.connect(feedbackFilter)
    feedbackFilter.connect(feedback)
    feedback.connect(delay)
    const wet = ctx.createGain()
    wet.gain.value = 0.6
    delay.connect(wet)
    wet.connect(bus)
    const send = ctx.createGain()
    send.gain.value = 1
    send.connect(delay)

    // Pad: filter rendah yang "bernapas" pelan.
    const padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = 820
    padFilter.Q.value = 0.25
    const padGain = ctx.createGain()
    padGain.gain.value = 1.15
    padFilter.connect(padGain)
    padGain.connect(bus)
    const breath = ctx.createOscillator()
    breath.frequency.value = 0.045
    const breathGain = ctx.createGain()
    breathGain.gain.value = 130
    breath.connect(breathGain)
    breathGain.connect(padFilter.frequency)
    breath.start()

    // Melodi: sebagian kering, sebagian dikirim ke gema.
    const melodyDry = ctx.createGain()
    melodyDry.gain.value = 1.0
    melodyDry.connect(bus)
    const melodySend = ctx.createGain()
    melodySend.gain.value = 0.75
    melodySend.connect(send)

    // Udara malam yang sangat pelan.
    if (this.noise) {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 480
      bp.Q.value = 0.35
      const g = ctx.createGain()
      g.gain.value = 0.009
      src.connect(bp)
      bp.connect(g)
      g.connect(bus)
      src.start()
    }

    const stereo = (value: number): StereoPannerNode | null => {
      if (typeof ctx.createStereoPanner !== 'function') return null
      const p = ctx.createStereoPanner()
      p.pan.value = Math.max(-1, Math.min(1, value))
      return p
    }

    /** Nada kotak musik: sinus lembut dengan dua parsial pelan, langsung masuk ke jalur melodi. */
    const pluck = (freq: number, gain: number, decay: number, when: number, panValue: number): void => {
      const panner = stereo(panValue)
      const out = ctx.createGain()
      if (panner) {
        out.connect(panner)
        panner.connect(melodyDry)
        panner.connect(melodySend)
      } else {
        out.connect(melodyDry)
        out.connect(melodySend)
      }
      const partials: Array<[number, number, number]> = [
        [1, 1, decay],
        [2.0, 0.26, decay * 0.55],
        [3.0, 0.07, decay * 0.3],
      ]
      for (const [mult, amp, d] of partials) {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq * mult
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, when)
        g.gain.exponentialRampToValueAtTime(gain * amp, when + 0.022)
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.022 + d)
        osc.connect(g)
        g.connect(out)
        osc.start(when)
        osc.stop(when + d + 0.25)
      }
    }

    /** Satu akor pad: tiap nada dibentuk dua osilator (segitiga + sinus) yang sedikit berbeda detune. */
    const playChord = (index: number, when: number): void => {
      const chord = CHORDS[index % CHORDS.length]
      const levels = [0.085, 0.065, 0.05, 0.04, 0.028]
      const attack = 2.3
      const hold = 4.6
      const release = 4.2
      chord.forEach((freq, i) => {
        const peak = levels[i] ?? 0.02
        const env = ctx.createGain()
        env.gain.setValueAtTime(0.0001, when)
        env.gain.exponentialRampToValueAtTime(peak, when + attack)
        env.gain.setValueAtTime(peak, when + attack + hold)
        env.gain.exponentialRampToValueAtTime(0.0001, when + attack + hold + release)
        const panner = stereo((i % 2 === 0 ? -1 : 1) * (0.1 + i * 0.035))
        if (panner) {
          env.connect(panner)
          panner.connect(padFilter)
        } else {
          env.connect(padFilter)
        }
        const tri = ctx.createOscillator()
        tri.type = 'triangle'
        tri.frequency.value = freq
        tri.detune.value = i % 2 === 0 ? 3 : -3
        const triGain = ctx.createGain()
        triGain.gain.value = 0.72
        tri.connect(triGain)
        triGain.connect(env)
        const sine = ctx.createOscillator()
        sine.type = 'sine'
        sine.frequency.value = freq
        sine.detune.value = i % 2 === 0 ? -4 : 4
        sine.connect(env)
        const end = when + attack + hold + release + 0.15
        tri.start(when)
        tri.stop(end)
        sine.start(when)
        sine.stop(end)
      })
      // Denting akar akor di awal birama, seperti botol kaca yang disentuh pelan.
      const root = CHORD_BELLS[index % CHORD_BELLS.length]
      pluck(root, 0.07, 3.6, when, -0.18)
      pluck(root * 2, 0.024, 2.6, when + 0.04, 0.2)
    }

    // Penjadwal: digerakkan jam nyata (bukan jam AudioContext) dan hanya menjadwalkan
    // saat context benar-benar "running". Bila browser menangguhkan audio, tidak ada
    // nada yang menumpuk; begitu audio hidup lagi, akor & melodi langsung menyusul.
    let chordIndex = 0
    let step = 5
    let phrasePos = 0
    let phraseLength = 5 + Math.floor(Math.random() * 3)
    const t0 = performance.now()
    let nextChordAt = t0 + 500
    let nextNoteAt = t0 + 2300

    const tick = (): void => {
      const now = performance.now()
      if (ctx.state === 'running') {
        if (now >= nextChordAt) {
          playChord(chordIndex, ctx.currentTime + 0.06)
          chordIndex++
          nextChordAt = now + BAR_SECONDS * 1000
        }
        if (now >= nextNoteAt) {
          nextNoteAt = now + 1500 + Math.random() * 1500
          if (!this.muted && Math.random() >= 0.2) {
            if (phrasePos >= phraseLength) {
              phrasePos = 0
              phraseLength = 5 + Math.floor(Math.random() * 3)
              step = [3, 4, 5][Math.floor(Math.random() * 3)]
            }
            const moves = step >= 7 ? [-2, -1, -1, 0] : [-2, -1, -1, 0, 1, 1, 2]
            step = Math.max(0, Math.min(SCALE.length - 1, step + moves[Math.floor(Math.random() * moves.length)]))
            const when = ctx.currentTime + 0.05
            const gain = 0.075 + Math.random() * 0.05
            const decay = 2.3 + Math.random() * 1.2
            pluck(SCALE[step], gain, decay, when, (Math.random() * 2 - 1) * 0.45)
            phrasePos++
            // Nada jawaban lembut: terselip di atasnya, sesekali saja.
            if (Math.random() < 0.26 && step + 2 <= SCALE.length - 1) {
              pluck(SCALE[step + 2], gain * 0.6, decay * 0.8, when + 0.42, (Math.random() * 2 - 1) * 0.3)
            }
          }
        }
      } else {
        // Tunda jadwal yang terlewat sampai audio benar-benar berjalan lagi.
        if (nextChordAt < now) nextChordAt = now + 280
        if (nextNoteAt < now) nextNoteAt = now + 700
      }
      setTimeout(tick, 250)
    }
    setTimeout(tick, 200)
  }

  private bowl(freq: number, gain: number, decay: number, when = 0): void {
    this.tone({ freq, gain, attack: 0.03, decay, when })
    this.tone({ freq: freq * 2.01, gain: gain * 0.28, attack: 0.02, decay: decay * 0.6, when })
    this.tone({ freq: freq * 2.99, gain: gain * 0.12, attack: 0.015, decay: decay * 0.35, when })
  }

  /* ---------------- isyarat permainan ---------------- */

  shuffle(): void {
    this.unlock()
    if (!this.ctx) return
    for (let i = 0; i < 3; i++) {
      const when = i * 0.42
      this.whoosh({ from: 420 + i * 180, to: 1500 + i * 250, duration: 0.4, gain: 0.075, q: 0.8, when })
      this.tone({ freq: 82 - i * 6, type: 'sine', gain: 0.07, attack: 0.01, decay: 0.22, when })
    }
  }

  deal(): void {
    this.whoosh({ from: 900, to: 2400, duration: 0.24, gain: 0.045, q: 1.1 })
  }

  pick(index: number): void {
    const note = PENTA[Math.min(PENTA.length - 1, 2 + index)]
    this.whoosh({ from: 700, to: 1900, duration: 0.16, gain: 0.04, q: 1.2 })
    this.tone({ freq: note, gain: 0.095, attack: 0.006, decay: 1.3 })
    this.tone({ freq: note * 2, gain: 0.03, attack: 0.006, decay: 0.8 })
  }

  flip(index: number): void {
    const base = 1 + (index % 3) * 0.06
    const notes = [261.63, 329.63, 392, 523.25]
    notes.forEach((n, i) => {
      this.tone({ freq: n * base, gain: 0.06 - i * 0.008, attack: 0.01, decay: 1.6, when: i * 0.055 })
    })
    this.whoosh({ from: 1600, to: 4200, duration: 0.35, gain: 0.028, q: 1.4 })
  }

  complete(): void {
    this.bowl(130.81, 0.1, 5, 0)
    this.bowl(196, 0.055, 4.2, 0.12)
    this.bowl(261.63, 0.04, 3.6, 0.24)
    ;[523.25, 659.25, 783.99].forEach((n, i) => {
      this.tone({ freq: n, gain: 0.028, attack: 0.02, decay: 2.4, when: 0.5 + i * 0.11 })
    })
  }

  /** Klik halus untuk tombol UI. */
  tap(): void {
    this.tone({ freq: 660, gain: 0.022, attack: 0.004, decay: 0.09 })
  }

  /** "Meong" pendek untuk kedua kucing meja. Tuxedo: rendah & bulat; Siamese: lebih tinggi & sengau. */
  meow(kind: 'tuxedo' | 'siamese'): void {
    this.unlock()
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const high = kind === 'siamese'
    const t0 = ctx.currentTime + 0.03
    const dur = (high ? 0.48 : 0.62) * (0.94 + Math.random() * 0.12)
    const pitch = 0.93 + Math.random() * 0.14
    const f0 = (high ? 560 : 410) * pitch
    const f1 = (high ? 880 : 640) * pitch
    const f2 = (high ? 520 : 360) * pitch

    let out: AudioNode = this.master
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.value = high ? 0.34 : -0.34
      panner.connect(this.master)
      out = panner
    }

    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(f0, t0)
    osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.3)
    osc.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
    const vib = ctx.createOscillator()
    vib.frequency.value = high ? 8.2 : 7.0
    const vibGain = ctx.createGain()
    vibGain.gain.value = high ? 11 : 8
    vib.connect(vibGain)
    vibGain.connect(osc.frequency)

    // Dua forman yang bergerak dari "i/ee" ke "a/ow" — memberi karakter suara "me-ong".
    const formant1 = ctx.createBiquadFilter()
    formant1.type = 'bandpass'
    formant1.Q.value = 2.4
    formant1.frequency.setValueAtTime(high ? 1500 : 1150, t0)
    formant1.frequency.linearRampToValueAtTime(high ? 2100 : 1600, t0 + dur * 0.35)
    formant1.frequency.linearRampToValueAtTime(high ? 1000 : 760, t0 + dur)
    const formant2 = ctx.createBiquadFilter()
    formant2.type = 'bandpass'
    formant2.Q.value = 3.2
    formant2.frequency.setValueAtTime(high ? 2800 : 2200, t0)
    formant2.frequency.linearRampToValueAtTime(high ? 1500 : 1150, t0 + dur)
    const formant2Gain = ctx.createGain()
    formant2Gain.gain.value = 0.45

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(0.5, t0 + 0.055)
    env.gain.setValueAtTime(0.5, t0 + dur * 0.58)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.07)

    osc.connect(formant1)
    osc.connect(formant2)
    formant1.connect(env)
    formant2.connect(formant2Gain)
    formant2Gain.connect(env)
    env.connect(out)
    osc.start(t0)
    osc.stop(t0 + dur + 0.12)
    vib.start(t0)
    vib.stop(t0 + dur + 0.12)
  }

  isUnlocked(): boolean {
    return this.unlocked
  }

  isRunning(): boolean {
    return this.ctx?.state === 'running'
  }
}

export const sound = new SoundEngine()

/**
 * Pasang "pembuka audio" pada gestur paling awal di halaman mana pun.
 * Browser (terutama Safari/WebView) hanya mengizinkan audio hidup bila dibuat/di-resume
 * langsung dari pointerdown/keydown. Listener dipasang sekali dan tetap ada seumur halaman.
 */
export function attachAudioUnlock(): () => void {
  if (typeof window === 'undefined') return () => undefined
  const prime = () => sound.unlock()
  const opts: AddEventListenerOptions = { capture: true, passive: true }
  const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchend', 'click']
  events.forEach((ev) => window.addEventListener(ev, prime, opts))
  return () => {
    events.forEach((ev) => window.removeEventListener(ev, prime, opts))
  }
}
