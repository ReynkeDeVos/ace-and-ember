import { cloudflare } from '@cloudflare/vite-plugin'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { redact } from '@tanstack/redact/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

import { offlineCopy } from './src/offline/build.ts'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_IMPRINT_')
  const isMissing = ['NAME', 'ADDRESS', 'EMAIL'].some((key) => !env[`VITE_IMPRINT_${key}`])
  if (command === 'build' && isMissing)
    console.warn('The imprint is empty. Fill in .env.production.local, see .env.example.')

  return {
    resolve: { tsconfigPaths: true },
    // Redact replaces React in bundled server dependencies as well.
    ssr: { noExternal: true },
    plugins: [
      cloudflare({ viteEnvironment: { name: 'ssr' } }),
      tailwindcss(),
      // One finished page for every address. Cloudflare hands it out for free, without the Worker.
      tanstackStart({
        spa: { prerender: { outputPath: '/index.html' } },
        prerender: { enabled: true, crawlLinks: false, autoSubfolderIndex: false },
      }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      redact(),
      // If the copy on the phones ever does harm: build and deploy once with false. It removes the copy
      // and itself from every phone at the next visit.
      offlineCopy(true),
    ],
  }
})
