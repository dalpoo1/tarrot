// Uji alur lengkap Meja Ramal dengan Chrome headless.
// Pemakaian: node scripts/e2e.mjs <desktop|mobile|five|daily|share|history> [width] [height]
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, '.shots')
mkdirSync(outDir, { recursive: true })

const scenario = process.argv[2] || 'desktop'
const viewport =
  scenario === 'mobile' || scenario === 'mobile-five'
    ? { width: 390, height: 844 }
    : { width: Number(process.argv[3] || 1440), height: Number(process.argv[4] || 900) }
const tag = `${scenario}-${viewport.width}x${viewport.height}`
const url = process.env.URL || 'http://localhost:5173/'

const chrome = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => existsSync(p))

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
})
const context = await browser.newContext({
  viewport,
  deviceScaleFactor: scenario.startsWith('mobile') ? 2 : 1,
  hasTouch: scenario.startsWith('mobile'),
  permissions: ['clipboard-read', 'clipboard-write'],
  acceptDownloads: true,
  reducedMotion: process.env.REDUCED === '1' ? 'reduce' : 'no-preference',
})
const page = await context.newPage()
const logs = []
page.on('console', (m) => {
  if (m.type() === 'error') logs.push(`[error] ${m.text()}`)
})
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`))

const wait = (ms) => page.waitForTimeout(ms)
const shot = async (name) => {
  const file = join(outDir, `${tag}-${name}.png`)
  await page.screenshot({ path: file })
  console.log('shot:', file)
}
const state = () => page.evaluate(() => {
  const s = window.__meja.getState()
  return {
    phase: s.phase,
    offer: s.offer,
    picked: s.picked,
    revealed: s.revealed,
    hoveredId: s.hoveredId,
    readingCode: s.reading?.code ?? null,
    readingCreatedAt: s.reading?.createdAt ?? null,
    history: s.history.length,
    spreadId: s.spreadId,
    tone: s.tone,
    category: s.category,
    question: s.question,
    sceneReady: s.sceneReady,
    aiEnabled: s.aiEnabled,
    aiStatus: s.aiStatus,
    aiModel: s.aiModel,
    settingsOpen: s.settingsOpen,
    ai: s.ai
      ? {
          status: s.ai.status,
          error: s.ai.error ?? null,
          fromCache: Boolean(s.ai.fromCache),
          model: s.ai.model ?? null,
          positions: s.ai.positions.filter(Boolean).length,
          headlineLen: (s.ai.headline || '').length,
          verdictLen: s.ai.verdict.length,
          threadLen: s.ai.thread.length,
          actions: s.ai.actions.length,
        }
      : null,
    aiCacheEntries: (() => {
      try {
        return Object.keys(JSON.parse(localStorage.getItem('meja-ramal:ai-cache') || '{}')).length
      } catch {
        return -1
      }
    })(),
  }
})

/** Klik kartu yang sedang ditawarkan dengan memindai kisi layar sampai hoveredId terisi. */
async function hoverAndPick(index, { doShot = false } = {}) {
  const { width, height } = viewport
  // area kandidat: meja di tengah/bawah
  const ys = [0.62, 0.58, 0.54, 0.5, 0.66, 0.46, 0.7]
  const xs = [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73, 0.2, 0.8]
  for (const fy of ys) {
    for (const fx of xs) {
      await page.mouse.move(width * fx, height * fy)
      await wait(70)
      const s = await state()
      if (s.hoveredId) {
        if (doShot) {
          await wait(500)
          await shot('hover')
        }
        await page.mouse.click(width * fx, height * fy)
        await wait(200)
        const after = await state()
        if (after.picked.length > index) return true
      }
    }
  }
  console.log(`!! gagal memilih kartu ke-${index + 1}`)
  return false
}

async function waitFor(fn, timeout = 20000, interval = 120) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await fn()) return true
    await wait(interval)
  }
  return false
}

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await waitFor(async () => (await state()).phase === 'menu', 30000)
  await wait(1200)

  if (scenario === 'desktop') {
    await shot('01-menu')
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    await wait(900)
    await shot('02-shuffle')
    await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0)
    await wait(1100)
    await shot('03-pick')
    // Uji tombol "Acak": memilih satu kartu tanpa mengetuk meja.
    if (process.env.RANDOM_PICK === '1') {
      await page.getByRole('button', { name: /Pick a card at random for me/i }).click()
      await wait(300)
      const s = await state()
      console.log('random pick ok:', s.picked.length === 1)
      await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0)
      await wait(800)
    }
    const hoverOk = await hoverAndPick(await page.evaluate(() => window.__meja.getState().picked.length), { doShot: true })
    console.log('pick1:', hoverOk)
    await wait(1250)
    await shot('04-next-offer')
    await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0)
    await wait(800)
    await hoverAndPick(1)
    await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0)
    await wait(800)
    await hoverAndPick(2)
    await wait(1950)
    await shot('05-reveal-mid')
    await waitFor(async () => (await state()).phase === 'reading', 15000)
    await wait(3800)
    await shot('06-reading')
    // sorot kartu kedua
    const thumbs = page.locator('.cardrow__thumb')
    await thumbs.nth(1).scrollIntoViewIfNeeded()
    await thumbs.nth(1).click()
    await wait(1400)
    await shot('07-focus-card2')
    await thumbs.nth(1).click()
    await page.evaluate(() => document.querySelector('.reading__scroll')?.scrollTo({ top: 99999 }))
    await wait(500)
    await shot('08-reading-end')
  } else if (scenario === 'five') {
    await page.getByRole('button', { name: 'Five Cards' }).click()
    await page.getByRole('button', { name: 'Mystic' }).click()
    await page.getByRole('button', { name: 'Love' }).click()
    await page.getByRole('combobox').count().catch(() => {})
    await page.getByLabel('Your question').fill('Apakah dia juga merasa hal yang sama?')
    await wait(300)
    await shot('01-menu-five')
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    for (let i = 0; i < 5; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 12000)
      await wait(1000)
      if (i === 0) await shot('02-pick-five')
      await hoverAndPick(i)
      await wait(250)
    }
    await wait(3800)
    await shot('03-reveal-five')
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(3800)
    await shot('04-reading-five')
  } else if (scenario === 'daily') {
    await page.getByRole('button', { name: /Draw today/i }).click()
    await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0, 12000)
    await wait(1000)
    await shot('01-daily-pick')
    await hoverAndPick(0)
    await waitFor(async () => (await state()).phase === 'reading', 15000)
    await wait(1500)
    await shot('02-daily-reading')
  } else if (scenario === 'history') {
    await page.getByRole('button', { name: /Reading history/i }).click()
    await wait(700)
    await shot('01-history-empty')
    await page.keyboard.press('Escape')
    await wait(300)
    // buat satu ramalan cepat
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    for (let i = 0; i < 3; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 12000)
      await wait(900)
      await hoverAndPick(i)
    }
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(1200)
    const first = await state()
    // buka riwayat via tombol? panel bacaan tidak punya tombol riwayat; buka lewat store seperti klik menu
    await page.evaluate(() => window.__meja.getState().setHistoryOpen(true))
    await wait(700)
    await shot('02-history-list')
    await page.locator('.history__item').first().click()
    await wait(1500)
    const second = await state()
    console.log('history reopen same code:', first.readingCode === second.readingCode, first.readingCode, second.readingCode)
  } else if (scenario === 'share') {
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    for (let i = 0; i < 3; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 12000)
      await wait(900)
      await hoverAndPick(i)
    }
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(3800)
    const before = await state()
    // dialog kartu bagikan → unduh PNG Story 9:16
    await page.getByRole('button', { name: /Save card/i }).click()
    await page.waitForSelector('.sharedlg__img', { timeout: 30000 })
    await wait(500)
    await shot('00-share-dialog-story')
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('.sharedlg').getByRole('button', { name: /Download PNG/i }).click(),
    ])
    const sharePath = join(outDir, `${tag}-share.png`)
    await download.saveAs(sharePath)
    console.log('share image:', sharePath)
    await wait(400)
    await shot('01-toast-saved')
    // ganti ke format Feed 4:5 lalu unduh lagi
    await page.locator('.sharedlg').getByRole('button', { name: 'Feed', exact: true }).click()
    await page.waitForSelector('.sharedlg__img[data-format="feed"]', { timeout: 30000 })
    await wait(400)
    await shot('00-share-dialog-feed')
    const [downloadFeed] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('.sharedlg').getByRole('button', { name: /Download PNG/i }).click(),
    ])
    await downloadFeed.saveAs(join(outDir, `${tag}-share-feed.png`))
    // tutup dialog sebelum memakai tombol di panel bacaan
    await page.locator('.sharedlg').getByRole('button', { name: /Close share card/i }).click()
    await wait(400)
    // salin tautan
    await page.getByRole('button', { name: /Copy link/i }).click()
    await wait(500)
    const link = await page.evaluate(() => navigator.clipboard.readText())
    console.log('link:', link)
    const page2 = await context.newPage()
    await page2.goto(link, { waitUntil: 'domcontentloaded' })
    await page2.waitForSelector('.reading', { timeout: 30000 })
    await page2.waitForTimeout(2200)
    const code2 = await page2.evaluate(() => window.__meja.getState().reading?.code)
    const cards2 = await page2.evaluate(() => window.__meja.getState().picked.map((p) => p.cardId + (p.reversed ? 'r' : '')).join(','))
    console.log('file vs hash:', before.readingCode, code2, cards2)
    await page2.screenshot({ path: join(outDir, `${tag}-02-opened-link.png`) })
    console.log('shot:', join(outDir, `${tag}-02-opened-link.png`))
    // pastikan tautan tidak menggandakan riwayat
    const hist2 = await page2.evaluate(() => window.__meja.getState().history.length)
    console.log('page2 history count:', hist2)
  } else if (scenario === 'five-share') {
    await page.getByRole('button', { name: 'Five Cards' }).click()
    await page.getByRole('button', { name: 'Bestie' }).click()
    await page.getByRole('button', { name: 'Career' }).click()
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    for (let i = 0; i < 5; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 12000)
      await wait(1000)
      await hoverAndPick(i)
      await wait(250)
    }
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(4200)
    await shot('01-reading-five')
    await page.getByRole('button', { name: /Save card/i }).click()
    await page.waitForSelector('.sharedlg__img', { timeout: 30000 })
    await wait(500)
    await shot('00-share-dialog-five')
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('.sharedlg').getByRole('button', { name: /Download PNG/i }).click(),
    ])
    const sharePath = join(outDir, `${tag}-share.png`)
    await download.saveAs(sharePath)
    console.log('share image:', sharePath)
  } else if (scenario === 'lang') {
    console.log('html lang:', await page.evaluate(() => document.documentElement.lang), '| title:', await page.title())
    console.log('spreads (en):', await page.locator('.spread__name').allInnerTexts())
    await shot('01-menu-en')
    // Ganti ke Bahasa Indonesia lewat tombol di bilah atas
    await page.getByRole('button', { name: 'Bahasa Indonesia' }).click()
    await wait(600)
    console.log('html lang:', await page.evaluate(() => document.documentElement.lang))
    console.log('spreads (id):', await page.locator('.spread__name').allInnerTexts())
    await shot('02-menu-id')
    await page.getByRole('button', { name: /Kocok kartu/i }).click()
    const randomBtnId = page.getByRole('button', { name: /Pilihkan satu kartu secara acak/i })
    for (let i = 0; i < 3; i++) {
      await randomBtnId.waitFor({ timeout: 15000 })
      await randomBtnId.click()
      await wait(1400)
      if (i < 2) await page.waitForTimeout(700)
    }
    await page.waitForSelector('.reading', { timeout: 30000 })
    await wait(4200)
    console.log('reading title (id):', await page.locator('#reading-title').innerText())
    console.log('cards (id):', await page.locator('.cardrow__name').allInnerTexts())
    console.log('question (id):', await page.locator('.reading__question').innerText())
    await shot('03-reading-id')
    await page.getByRole('button', { name: /Simpan kartu/i }).click()
    await page.waitForSelector('.sharedlg__img', { timeout: 30000 })
    await wait(400)
    await shot('00-share-dialog-id')
    const [dlId] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('.sharedlg').getByRole('button', { name: /Unduh PNG/i }).click(),
    ])
    await dlId.saveAs(join(outDir, `${tag}-share-id.png`))
    await page.locator('.sharedlg').getByRole('button', { name: /Tutup kartu bagikan/i }).click()
    await wait(400)
    // Ganti ke English dari dalam panel bacaan
    await page.locator('.reading').getByRole('button', { name: 'English' }).click()
    await wait(4200)
    console.log('reading title (en):', await page.locator('#reading-title').innerText())
    console.log('cards (en):', await page.locator('.cardrow__name').allInnerTexts())
    console.log('question (en):', await page.locator('.reading__question').innerText())
    console.log('paragraph 1 (en):', (await page.locator('.narrative p').first().innerText()).slice(0, 140) + '…')
    await shot('04-reading-en')
    await page.getByRole('button', { name: /Save card/i }).click()
    await page.waitForSelector('.sharedlg__img', { timeout: 30000 })
    await wait(400)
    const [dlEn] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.locator('.sharedlg').getByRole('button', { name: /Download PNG/i }).click(),
    ])
    await dlEn.saveAs(join(outDir, `${tag}-share-en.png`))
    await page.locator('.sharedlg').getByRole('button', { name: /Close share card/i }).click()
    await wait(300)
    // Kembali ke menu dan uji persistensi bahasa
    await page.getByRole('button', { name: /New reading/i }).click()
    await waitFor(async () => (await state()).phase === 'menu')
    await wait(900)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitFor(async () => (await state()).phase === 'menu', 30000)
    await wait(800)
    console.log('after reload (en persisted):', await page.evaluate(() => document.documentElement.lang), await page.locator('.landing__tagline').innerText())
    await page.getByRole('button', { name: 'Bahasa Indonesia' }).click()
    await wait(400)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitFor(async () => (await state()).phase === 'menu', 30000)
    await wait(800)
    console.log('after reload (id persisted):', await page.evaluate(() => document.documentElement.lang), await page.locator('.landing__tagline').innerText())
  } else if (scenario === 'cats') {
    const bubbleText = async () => (await page.locator('.catbubble').innerText().catch(() => 'none')).replace(/\n/g, ' | ')
    await wait(700)
    // Hover & klik kucing tuxedo (Kopi) lalu siamese (Susu) di halaman depan
    await page.mouse.move(750, 380)
    await wait(450)
    await shot('01-hover-tuxedo')
    await page.mouse.click(750, 380)
    await wait(450)
    console.log('bubble tuxedo:', await bubbleText())
    await shot('02-click-tuxedo')
    await page.mouse.click(1235, 380)
    await wait(450)
    console.log('bubble siamese:', await bubbleText(), '| jumlah bubble:', await page.locator('.catbubble').count())
    await shot('03-click-siamese')
    // Mulai bermain → fase pick: klik kucing tidak boleh memilih kartu
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    await waitFor(async () => {
      const s = await state()
      return s.phase === 'pick' && s.offer.length > 0
    }, 15000)
    await wait(1100)
    await shot('04-pick-with-cats')
    let catClicked = false
    for (const [x, y] of [[520, 345], [920, 345], [525, 320], [915, 320], [530, 360], [910, 360]]) {
      await page.mouse.click(x, y)
      await wait(260)
      if ((await page.locator('.catbubble').count()) > 0) {
        catClicked = true
        break
      }
    }
    const s2 = await state()
    console.log('klik kucing di fase pick:', catClicked, '| kartu terpilih (harus 0):', s2.picked.length, '| bubble:', await bubbleText())
    await shot('05-pick-cat-bubble')
    // Selesaikan bacaan 3 kartu via tombol Random
    const rnd = page.getByRole('button', { name: /Pick a card at random for me/i })
    for (let i = 0; i < 3; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 15000)
      await wait(900)
      await rnd.click()
      await wait(500)
    }
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(4200)
    await page.mouse.click(140, 230)
    await wait(500)
    console.log('klik kucing di panel bacaan:', await bubbleText())
    await shot('06-reading-cat-bubble')
    const box = await page.locator('.catbubble').boundingBox().catch(() => null)
    console.log('bubble bounds:', box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}` : 'none')
  } else if (scenario === 'ai') {
    // 1) Pengaturan: status server AI & sakelar opt-in
    await page.getByRole('button', { name: /^Settings$/ }).click()
    await wait(700)
    console.log('settings open:', (await state()).settingsOpen, '| status:', await page.locator('.settings__status').innerText())
    console.log('switch default (harus true):', await page.locator('.switch').getAttribute('aria-checked'), '| store aiEnabled:', (await state()).aiEnabled, '| disabled:', await page.locator('.switch').isDisabled())
    await shot('01-settings-default-on')
    // Matikan lalu nyalakan lagi untuk menguji persistensi
    await page.locator('.switch').click()
    await wait(300)
    console.log('switch after click (off):', await page.locator('.switch').getAttribute('aria-checked'), '| pref:', await page.evaluate(() => localStorage.getItem('meja-ramal:ai')))
    await page.locator('.switch').click()
    await wait(300)
    console.log('switch on again:', await page.locator('.switch').getAttribute('aria-checked'), '| store aiEnabled:', (await state()).aiEnabled, '| pref:', await page.evaluate(() => localStorage.getItem('meja-ramal:ai')))
    await shot('02-settings-on')
    await page.keyboard.press('Escape')
    await wait(400)
    // 2) Mulai bacaan → pilih 3 kartu via Random
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    const rnd = page.getByRole('button', { name: /Pick a card at random for me/i })
    for (let i = 0; i < 3; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 15000)
      await wait(900)
      await rnd.click()
      await wait(500)
    }
    await page.waitForSelector('.reading', { timeout: 20000 })
    // Amati status AI: loading → streaming → done
    const seen = new Set()
    const t0 = Date.now()
    let streamingShot = false
    let loadingShot = false
    while (Date.now() - t0 < 30000) {
      const s = await state()
      if (s.ai) seen.add(s.ai.status)
      if (s.ai?.status === 'loading' && !loadingShot) {
        loadingShot = true
        await shot('03-ai-loading')
      }
      if (s.ai?.status === 'streaming' && (s.ai.positions > 0 || s.ai.threadLen > 0) && !streamingShot) {
        streamingShot = true
        await shot('04-ai-streaming')
      }
      if (s.ai && (s.ai.status === 'done' || s.ai.status === 'error')) break
      await wait(120)
    }
    const ai1 = await state()
    console.log('AI phases seen:', [...seen].join(' → '), '| final:', JSON.stringify(ai1.ai), '| ms:', Date.now() - t0)
    console.log('badge AI:', await page.locator('.badge--ai').count(), '| position readings:', await page.locator('.cardrow__reading').count(), '| thread:', await page.locator('.segment--thread').count(), '| advice box:', await page.locator('.narrative__advice').count(), '| credit:', await page.locator('.ai-credit').innerText().catch(() => 'none'))
    const story1 = await page.locator('.flow .cardrow__reading, .flow .segment__body').allInnerTexts()
    const verdict1 = await page.locator('.verdict__text').innerText()
    console.log('verdict:', verdict1)
    console.log('segments:', story1.length, '| words:', story1.join(' ').split(/\s+/).filter(Boolean).length)
    console.log('segment P1:', (story1[0] ?? '').slice(0, 150) + '…')
    console.log('advice:', await page.locator('.narrative__advice p, .narrative__advice li').first().innerText().catch(() => 'none'))
    console.log('cache entries:', ai1.aiCacheEntries)
    await shot('05-ai-done')
    // 3) Muat ulang halaman dengan tautan #r=… → AI harus langsung dari cache localStorage
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.reading', { timeout: 30000 })
    await waitFor(async () => {
      const s = await state()
      return s.ai && s.ai.status === 'done'
    }, 15000)
    await wait(600)
    const ai2 = await state()
    console.log('setelah reload → fromCache:', ai2.ai?.fromCache, '| status:', ai2.ai?.status, '| cerita sama:', (await page.locator('.flow .cardrow__reading, .flow .segment__body').allInnerTexts()).join(' ') === story1.join(' '), '| cache entries:', ai2.aiCacheEntries)
    // 4) Ganti bahasa ke Indonesia → AI menulis ulang dalam Bahasa Indonesia
    await page.locator('.reading').getByRole('button', { name: 'Bahasa Indonesia' }).click()
    await wait(200)
    const seenId = new Set()
    const t1 = Date.now()
    while (Date.now() - t1 < 30000) {
      const s = await state()
      if (s.ai) seenId.add(s.ai.status)
      if (s.ai && (s.ai.status === 'done' || s.ai.status === 'error')) break
      await wait(120)
    }
    const aiId = await state()
    console.log('ID phases:', [...seenId].join(' → '), '| final:', JSON.stringify(aiId.ai), '| cache entries:', aiId.aiCacheEntries)
    console.log('ID verdict:', await page.locator('.verdict__text').innerText())
    console.log('ID story P1:', (await page.locator('.flow .cardrow__reading').first().innerText()).slice(0, 150) + '…')
    await wait(500)
    await shot('06-ai-done-id')
    // 5) Matikan AI lewat Pengaturan → bacaan kembali ke template offline
    await page.getByRole('button', { name: /Ramalan baru/i }).click()
    await waitFor(async () => (await state()).phase === 'menu')
    await wait(600)
    await page.getByRole('button', { name: /^Pengaturan$/ }).click()
    await wait(500)
    await page.locator('.switch').click()
    await wait(250)
    console.log('switch off:', await page.locator('.switch').getAttribute('aria-checked'), '| pref:', await page.evaluate(() => localStorage.getItem('meja-ramal:ai')))
    await page.keyboard.press('Escape')
    await wait(300)
    await page.getByRole('button', { name: /Kocok kartu/i }).click()
    const rndId = page.getByRole('button', { name: /Pilihkan satu kartu secara acak/i })
    for (let i = 0; i < 3; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 15000)
      await wait(900)
      await rndId.click()
      await wait(500)
    }
    await page.waitForSelector('.reading', { timeout: 20000 })
    await wait(2500)
    const offState = await state()
    console.log('AI off → ai:', JSON.stringify(offState.ai), '| badge AI:', await page.locator('.badge--ai').count(), '| template paragraphs:', await page.locator('.narrative p').count(), '| ai-loading:', await page.locator('.ai-loading').count())
    await shot('07-ai-off-template')
  } else if (scenario === 'ai-limit') {
    // Untuk server dev dengan AI_MOCK=1 & AI_DAILY_LIMIT=1: panggilan AI kedua kena 429 → fallback + catatan.
    await page.getByRole('button', { name: /^Settings$/ }).click()
    await wait(600)
    console.log('settings status (mock):', await page.locator('.settings__status').innerText())
    if ((await page.locator('.switch').getAttribute('aria-checked')) !== 'true') {
      await page.locator('.switch').click()
      await wait(250)
    }
    await page.keyboard.press('Escape')
    await wait(300)
    const runOne = async (n) => {
      if (n > 1) {
        await page.getByRole('button', { name: /Shuffle again/i }).click()
      } else {
        await page.getByRole('button', { name: /Shuffle the deck/i }).click()
      }
      const rnd = page.getByRole('button', { name: /Pick a card at random for me/i })
      for (let i = 0; i < 3; i++) {
        await waitFor(async () => {
          const s = await state()
          return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
        }, 15000)
        await wait(900)
        await rnd.click()
        await wait(500)
      }
      await page.waitForSelector('.reading', { timeout: 20000 })
      const t = Date.now()
      while (Date.now() - t < 15000) {
        const s = await state()
        if (s.ai && (s.ai.status === 'done' || s.ai.status === 'error')) break
        await wait(100)
      }
      return state()
    }
    const first = await runOne(1)
    console.log('bacaan 1:', JSON.stringify(first.ai), '| badge:', await page.locator('.badge--ai').count(), '| mock terlihat:', (await page.locator('.verdict__text').innerText()).startsWith('(mock)'))
    await shot('01-ai-mock-done')
    const second = await runOne(2)
    console.log('bacaan 2:', JSON.stringify(second.ai), '| ai-note:', (await page.locator('.ai-note').innerText().catch(() => 'none')).replace(/\n/g, ' | '), '| retry btn:', await page.locator('.ai-note__btn').count(), '| template paragraphs:', await page.locator('.narrative p').count(), '| badge:', await page.locator('.badge--ai').count())
    await wait(400)
    await shot('02-ai-limit-fallback')
  } else if (scenario === 'mobile') {
    await shot('01-menu')
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    await waitFor(async () => (await state()).phase === 'pick' && (await state()).offer.length > 0, 12000)
    await wait(1200)
    await shot('02-pick')
    for (let i = 0; i < 3; i++) {
      if (i > 0) {
        await waitFor(async () => {
          const s = await state()
          return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
        }, 12000)
        await wait(1000)
      }
      await hoverAndPick(i)
      await wait(300)
      if (i === 0) await shot('03-picked-one')
    }
    await wait(1900)
    await shot('04-reveal')
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(3800)
    await shot('05-reading')
    await page.evaluate(() => document.querySelector('.reading__scroll')?.scrollTo({ top: 640 }))
    await wait(500)
    await shot('06-reading-mid')
  } else if (scenario === 'mobile-five') {
    await page.getByRole('button', { name: 'Five Cards' }).click()
    await page.getByRole('button', { name: 'Bestie' }).click()
    await wait(200)
    await page.evaluate(() => document.querySelector('.landing')?.scrollTo({ top: 9999 }))
    await wait(400)
    await shot('01-menu-bottom')
    await page.getByRole('button', { name: /Shuffle the deck/i }).click()
    for (let i = 0; i < 5; i++) {
      await waitFor(async () => {
        const s = await state()
        return s.phase === 'pick' && s.offer.length > 0 && s.picked.length === i
      }, 12000)
      await wait(1000)
      if (i === 0) await shot('02-pick-five')
      await hoverAndPick(i)
      await wait(250)
    }
    await wait(1800)
    await shot('03-reveal-five')
    await waitFor(async () => (await state()).phase === 'reading', 20000)
    await wait(3800)
    await shot('04-reading-five')
  }
  console.log('final:', JSON.stringify(await state()))
} catch (err) {
  console.log('SCRIPT ERROR:', err.message)
  await shot('error').catch(() => {})
} finally {
  console.log(logs.length ? `--- console errors ---\n${[...new Set(logs)].slice(0, 20).join('\n')}` : 'no console errors')
  await browser.close()
}



