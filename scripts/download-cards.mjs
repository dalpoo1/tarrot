// Downloads the public-domain Rider–Waite–Smith tarot deck (1909) from Wikimedia Commons.
// Throttled to respect Wikimedia's rate limits. Re-run safely: existing files are skipped.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'cards')
mkdirSync(outDir, { recursive: true })

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const majors = [
  ['fool', 'RWS_Tarot_00_Fool.jpg'],
  ['magician', 'RWS_Tarot_01_Magician.jpg'],
  ['priestess', 'RWS_Tarot_02_High_Priestess.jpg'],
  ['empress', 'RWS_Tarot_03_Empress.jpg'],
  ['emperor', 'RWS_Tarot_04_Emperor.jpg'],
  ['hierophant', 'RWS_Tarot_05_Hierophant.jpg'],
  ['lovers', 'RWS_Tarot_06_Lovers.jpg'],
  ['chariot', 'RWS_Tarot_07_Chariot.jpg'],
  ['strength', 'RWS_Tarot_08_Strength.jpg'],
  ['hermit', 'RWS_Tarot_09_Hermit.jpg'],
  ['wheel', 'RWS_Tarot_10_Wheel_of_Fortune.jpg'],
  ['justice', 'RWS_Tarot_11_Justice.jpg'],
  ['hanged', 'RWS_Tarot_12_Hanged_Man.jpg'],
  ['death', 'RWS_Tarot_13_Death.jpg'],
  ['temperance', 'RWS_Tarot_14_Temperance.jpg'],
  ['devil', 'RWS_Tarot_15_Devil.jpg'],
  ['tower', 'RWS_Tarot_16_Tower.jpg'],
  ['star', 'RWS_Tarot_17_Star.jpg'],
  ['moon', 'RWS_Tarot_18_Moon.jpg'],
  ['sun', 'RWS_Tarot_19_Sun.jpg'],
  ['judgement', 'RWS_Tarot_20_Judgement.jpg'],
  ['world', 'RWS_Tarot_21_World.jpg'],
]
const suits = [
  ['wands', 'Wands'],
  ['cups', 'Cups'],
  ['swords', 'Swords'],
  ['pentacles', 'Pents'],
]
const minors = []
for (const [suit, prefix] of suits) {
  for (let i = 1; i <= 14; i++) {
    minors.push([`${suit}-${String(i).padStart(2, '0')}`, `${prefix}${String(i).padStart(2, '0')}.jpg`])
  }
}

const all = [...majors, ...minors]
const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function urlFor(file) {
  const h = createHash('md5').update(file).digest('hex')
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${file}/500px-${file}`
}

let ok = 0
let failed = []
for (const [id, file] of all) {
  if (only && !only.has(id)) continue
  const dest = join(outDir, `${id}.jpg`)
  if (existsSync(dest) && statSync(dest).size > 5000) {
    ok++
    continue
  }
  let done = false
  for (let attempt = 0; attempt < 6 && !done; attempt++) {
    try {
      const res = await fetch(urlFor(file), { headers: { 'User-Agent': UA, Referer: 'https://commons.wikimedia.org/' } })
      const type = res.headers.get('content-type') || ''
      if (res.ok && type.startsWith('image/')) {
        const buf = Buffer.from(await res.arrayBuffer())
        writeFileSync(dest, buf)
        ok++
        done = true
        console.log(`ok   ${id} (${(buf.length / 1024).toFixed(0)} KB)`)
      } else if (res.status === 404) {
        console.log(`404  ${id} ${file}`)
        break
      } else {
        console.log(`wait ${id} status ${res.status}, attempt ${attempt + 1}`)
        await sleep(4000 + attempt * 4000)
      }
    } catch (err) {
      console.log(`err  ${id} ${err.message}`)
      await sleep(3000)
    }
  }
  if (!done) failed.push(`${id} (${file})`)
  await sleep(1100)
}
console.log(`\nDone. ok=${ok} failed=${failed.length}`)
if (failed.length) console.log('FAILED:\n' + failed.join('\n'))
