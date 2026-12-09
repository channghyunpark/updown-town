import { defineConfig, loadEnv } from 'vite'
import { createVillageRelay } from './server/village-relay.mjs'
import react from '@vitejs/plugin-react'
import { createAiHandler } from './server/ai.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const api = () => createAiHandler({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL, ttsModel: env.GEMINI_TTS_MODEL })
  return {
    plugins: [react(), {
      name: 'little-town-server-api',
      configureServer(server) { server.middlewares.use(api()); if (server.httpServer) { const relay = createVillageRelay(server.httpServer); server.httpServer.once('close', () => { void relay.dispose() }); } },
      configurePreviewServer(server) { server.middlewares.use(api()); const relay = createVillageRelay(server.httpServer); server.httpServer.once('close', () => { void relay.dispose() }); },
    }],
    build: { rollupOptions: { input: ['index.html', 'Up-Down-Town_Fidelity-03.html'] } },
    server: { host: '0.0.0.0' },
  }
})
