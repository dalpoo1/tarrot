// Membundel serverless function (server/reading.ts + semua impor src/) menjadi satu berkas
// ESM mandiri di api/reading.js, sehingga Vercel tidak perlu meresolusi impor lintas folder.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

await build({
  entryPoints: [join(root, 'server', 'reading.ts')],
  outfile: join(root, 'api', 'reading.js'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  legalComments: 'none',
  logLevel: 'warning',
  banner: {
    js: '// Dibuat otomatis oleh scripts/build-api.mjs dari server/reading.ts — jangan diedit manual.',
  },
})

console.log('api/reading.js → dibundel dari server/reading.ts')
