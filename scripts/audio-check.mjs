// Memeriksa musik latar baru: aktif setelah tombol ditekan, tidak hening, dan tidak clipping.
// Menangkap AudioContext & GainNode utama lewat init script, lalu mengukur puncak sinyal.
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'

const url = process.env.URL || 'http://localhost:5173/'
const chrome = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p))

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  // Sengaja tanpa flag autoplay: uji kebijakan autoplay yang sebenarnya.\n  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))

await page.addInitScript(() => {
  const Orig = window.AudioContext
  if (!Orig) return
  const Wrapped = function (...args) {
    const ctx = new Orig(...args)
    window.__ctx = ctx
    if (!window.__origCreateGain) {
      window.__origCreateGain = Orig.prototype.createGain
      Orig.prototype.createGain = function () {
        const g = window.__origCreateGain.call(this)
        if (!window.__masterGain && ctx === this) window.__masterGain = g
        return g
      }
    }
    return ctx
  }
  Wrapped.prototype = Orig.prototype
  window.AudioContext = Wrapped
})

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.landing', { timeout: 30000 })
  await page.waitForTimeout(800)
  console.log('ctx before gesture:', await page.evaluate(() => (window.__ctx ? window.__ctx.state : 'not created')))
  await page.getByRole('button', { name: /Shuffle the deck/i }).click()
  // biarkan kocokan selesai dan musik berputar
  await page.waitForTimeout(9000)

  const result = await page.evaluate(async () => {
    const ctx = window.__ctx
    const master = window.__masterGain
    if (!ctx || !master) return { error: 'no ctx/master' }
    const an = ctx.createAnalyser()
    an.fftSize = 2048
    master.connect(an)
    const buf = new Float32Array(an.fftSize)
    let peak = 0
    let sumSq = 0
    let samples = 0
    const start = performance.now()
    while (performance.now() - start < 4000) {
      an.getFloatTimeDomainData(buf)
      for (let i = 0; i < buf.length; i++) {
        const v = Math.abs(buf[i])
        if (v > peak) peak = v
        sumSq += buf[i] * buf[i]
      }
      samples += buf.length
      await new Promise((r) => setTimeout(r, 90))
    }
    return {
      state: ctx.state,
      sampleRate: ctx.sampleRate,
      peak: Number(peak.toFixed(4)),
      rms: Number(Math.sqrt(sumSq / samples).toFixed(4)),
      masterGain: master.gain.value,
    }
  })
  console.log('audio check:', JSON.stringify(result))
} catch (err) {
  console.log('AUDIO CHECK ERROR:', err.message)
} finally {
  console.log(errors.length ? `console errors:\n${[...new Set(errors)].slice(0, 8).join('\n')}` : 'no console errors')
  await browser.close()
}
