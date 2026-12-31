import { offlineWave, sounds } from './src/lib/ambience.ts'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const headers = {
  'Content-Security-Policy': "media-src 'self' blob:; frame-src https://www.youtube.com/embed/ https://player.bilibili.com/player.html; object-src 'none'; script-src 'self' 'unsafe-inline'",
}

export default defineConfig({
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'liquid-glass', test: /[\\/](liquid-glass|@ui-sdk)[\\/]/ }] } },
    },
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    react(),
    {
      name: 'offline-ambience',
      apply: 'build',
      generateBundle() {
        for (const sound of sounds) {
          for (const seconds of [11, 17] as const) {
            this.emitFile({ type: 'asset', fileName: 'ambience/' + sound + '-' + seconds + '.wav', source: offlineWave(sound, seconds) })
          }
        }
      },
    },
    tailwindcss(),
    {
      name: 'still-media',
      // Keep the Phase 3 media policy consistent across CLI and programmatic previews.
      config: () => ({ server: { headers }, preview: { headers } }),
    },
  ],
})
