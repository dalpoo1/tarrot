// Uji asap build produksi (tanpa kait pengujian): hanya DOM & tombol yang terlihat.
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const url = process.env.URL || 'http://localhost:4173/'
const chrome = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p))

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.landing', { timeout: 30000 })
  console.log('landing ok; title:', await page.title())
  console.log('dev hook in prod build:', await page.evaluate(() => typeof window.__meja))
  await page.getByRole('button', { name: /Shuffle the deck/i }).click()
  await page.waitForSelector('.hud__btn', { timeout: 15000 })
  const randomBtn = page.getByRole('button', { name: /Pick a card at random for me/i })
  for (let i = 0; i < 3; i++) {
    await randomBtn.click()
    await page.waitForTimeout(1300)
    if (i < 2) await page.waitForSelector('.hud__btn', { timeout: 15000 })
  }
  await page.waitForSelector('.reading', { timeout: 30000 })
  await page.waitForTimeout(2500)
  console.log('reading title:', await page.locator('#reading-title').innerText())
  console.log('cards:', await page.locator('.cardrow__name').allInnerTexts())
  console.log('hash has reading token:', (await page.evaluate(() => location.hash)).startsWith('#r='))
  await page.screenshot({ path: join(root, '.shots', 'prod-reading.png') })
  console.log('final url:', page.url().slice(0, 60) + '…')
} catch (err) {
  console.log('SMOKE ERROR:', err.message)
  await page.screenshot({ path: join(root, '.shots', 'prod-error.png') }).catch(() => {})
} finally {
  console.log(errors.length ? `console errors:\n${[...new Set(errors)].slice(0, 10).join('\n')}` : 'no console errors')
  await browser.close()
}
