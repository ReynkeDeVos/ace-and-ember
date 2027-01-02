import { cloudflare } from '@cloudflare/vite-plugin'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { redact } from '@tanstack/redact/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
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
  ],
})
