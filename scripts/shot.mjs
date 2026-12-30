// Skrip pratinjau: membuka game di Chrome headless, mengambil tangkapan layar tiap tahap.
// Pemakaian: node scripts/shot.mjs [nama-tahap] [width] [height]
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, '.shots')
mkdirSync(outDir, { recursive: true })

const stage = process.argv[2] || 'menu'
const width = Number(process.argv[3] || 1440)
const height = Number(process.argv[4] || 900)
const url = process.env.URL || 'http://localhost:5173/'

const chrome = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p))

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--autoplay-policy=no-user-gesture-required',
  ],
})

const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: process.env.REDUCED === '1' ? 'reduce' : 'no-preference',
})
const page = await context.newPage()
const logs = []
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') logs.push(`[${msg.type()}] ${msg.text()}`)
})
page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`))

const shot = async (name) => {
  const file = join(outDir, `${name}-${width}x${height}.png`)
  await page.screenshot({ path: file })
  console.log('shot:', file)
}

const wait = (ms) => page.waitForTimeout(ms)

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.landing, .reading', { timeout: 30000 })
  await wait(1600)

  if (stage === 'menu') {
    await shot('01-menu')
  } else if (stage === 'all' || stage === 'flow') {
    await shot('01-menu')
    await page.getByRole('button', { name: /Kocok kartu/i }).click()
    await wait(1100)
    await shot('02-shuffle')
    await page.waitForSelector('.hud__title:has-text("Pilih")', { timeout: 15000 })
    await wait(900)
    await shot('03-pick')
    // pilih 3 kartu dengan mengklik di tengah layar (kanan, karena landing tidak ada)
    const picks = 3
    for (let i = 0; i < picks; i++) {
      const pos = await page.evaluate(() => {
        const w = window.innerWidth
        const h = window.innerHeight
        return { w, h }
      })
      // klik kandidat posisi sampai ada kartu yang terpilih
      const xs = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]
      const ys = [0.56, 0.6, 0.52, 0.64, 0.48]
      let picked = false
      for (const fy of ys) {
        for (const fx of xs) {
          await page.mouse.click(pos.w * fx, pos.h * fy)
          await wait(120)
          const count = await page.evaluate(() => document.querySelectorAll('.pip[data-on]').length)
          if (count > i) {
            picked = true
            break
          }
        }
        if (picked) break
      }
      if (!picked) console.log(`PICK FAILED for card ${i + 1}`)
      await wait(300)
      if (i === 0) await shot('04-first-picked')
      await wait(1300)
    }
    await wait(900)
    await shot('05-reveal')
    await page.waitForSelector('.reading', { timeout: 20000 })
    await wait(1400)
    await shot('06-reading')
    await page.evaluate(() => document.querySelector('.reading__scroll')?.scrollTo({ top: 700 }))
    await wait(500)
    await shot('07-reading-mid')
    await page.evaluate(() => document.querySelector('.reading__scroll')?.scrollTo({ top: 99999 }))
    await wait(500)
    await shot('08-reading-end')
  } else if (stage === 'reading') {
    await shot('reading')
  }
} catch (err) {
  console.log('SCRIPT ERROR:', err.message)
  await shot('error')
} finally {
  if (logs.length) {
    console.log('--- console ---')
    console.log([...new Set(logs)].slice(0, 30).join('\n'))
  } else {
    console.log('no console errors')
  }
  await browser.close()
}
