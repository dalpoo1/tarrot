import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import readingHandler from './server/reading'

/**
 * Menjalankan serverless function `api/reading.ts` di dalam Vite dev & preview server,
 * sehingga endpoint /api/reading bisa dipakai lokal tanpa `vercel dev`.
 */
function localApi(): Plugin {
  const attach = (middlewares: { use: (path: string, fn: (req: unknown, res: unknown, next: () => void) => void) => void }) => {
    middlewares.use('/api/reading', (req, res) => {
      Promise.resolve(readingHandler(req as never, res as never)).catch((err: unknown) => {
        console.error('[api/reading] error:', err)
        const response = res as { headersSent?: boolean; statusCode?: number; end: (body?: string) => void }
        if (!response.headersSent && response.statusCode) {
          response.statusCode = 500
          response.end(JSON.stringify({ error: 'server_error' }))
        }
      })
    })
  }
  return {
    name: 'meja-ramal-local-api',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  // Muat variabel server (DEEPSEEK_API_KEY, dst.) dari .env / .env.local ke process.env.
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL', 'DEEPSEEK_BASE_URL', 'AI_DAILY_LIMIT', 'AI_MOCK']) {
    if (env[key] !== undefined && process.env[key] === undefined) process.env[key] = env[key]
  }
  return {
    plugins: [react(), localApi()],
    server: { host: true, port: 5173 },
    preview: { host: true, port: 4173 },
    build: { target: 'es2022', chunkSizeWarningLimit: 1600 },
  }
})
