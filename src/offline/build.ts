import { createHash } from 'node:crypto'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import type { Plugin } from 'vite'

const numberOf = (content: string | Buffer) =>
  createHash('sha256').update(content).digest('hex').slice(0, 8)

const source = (name: string) => readFileSync(join(import.meta.dirname, `${name}.js`), 'utf8')

/** Writes /sw.js once all pages are finished: what there is to keep, and then how to keep it. */
export const offlineCopy = (isOn: boolean): Plugin => ({
  name: 'offline-copy',
  enforce: 'post',
  buildApp: {
    order: 'post',
    async handler({ config, environments }) {
      const folder = resolve(config.root, environments['client']!.config.build.outDir)
      const write = (text: string) => writeFileSync(join(folder, 'sw.js'), text)
      if (!isOn) return write(source('off'))

      const page = readFileSync(join(folder, 'index.html'), 'utf8')
      const code = globSync('assets/*', { cwd: folder, exclude: ['**/*.map'] })
      if (code.length === 0) throw new Error('There is no code to keep for playing offline.')
      const pictures = globSync(['art/**/*.webp', 'sfx/*.mp3'], { cwd: folder })
      const list = `const PAGE = ${JSON.stringify(page)}
const CODE = ${JSON.stringify(code.toSorted().map((path) => `/${path}`))}
const PICTURES = ${JSON.stringify(
        Object.fromEntries(
          pictures
            .toSorted()
            .map((path) => [`/${path}`, numberOf(readFileSync(join(folder, path)))]),
        ),
      )}
`
      write(`${list}const VERSION = '${numberOf(list)}'\n${source('worker')}`)
    },
  },
})
