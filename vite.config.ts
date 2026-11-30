import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

/**
 * Modes that get the family's private content: the dev server (`npm start`), tests and
 * `npm run build:family`. Every other mode, including `npm run build:web` and a bare `vite build`,
 * gets none, so the safe build is the default.
 */
const FAMILY_MODES = ['development', 'test', 'family']

/**
 * Two builds from one codebase (README.md, "Builds"). The game imports its family content as
 * `virtual:family`; this resolves it to private/index.ts in the family modes when that folder
 * exists, and to the empty src/family/none.ts otherwise. Outside the family modes it also stops
 * the build if any file under private/ is loaded at all, so the website bundle can't pick one up
 * some other way. scripts/check-web-build.ts then checks the output itself.
 */
function family(mode: string): Plugin {
  const included = FAMILY_MODES.includes(mode)
  let privateDir = ''
  let entry = ''
  let none = ''
  return {
    name: 'mahjitos-family',
    enforce: 'pre',
    configResolved(config) {
      privateDir = normalizePath(resolve(config.root, 'private'))
      entry = normalizePath(resolve(privateDir, 'index.ts'))
      none = normalizePath(resolve(config.root, 'src/family/none.ts'))
    },
    resolveId(id) {
      if (id === 'virtual:family') return included && existsSync(entry) ? entry : none
    },
    configureVitest(context) {
      // Vitest keeps transformed files between runs (node_modules/.vitest-cache), and a transform
      // holds the resolved family import. Keying the cache on private/ being there stops a run
      // after the folder comes or goes from reusing the other state's files.
      context.defineCacheKeyGenerator(() => (included && existsSync(entry) ? 'family' : 'none'))
    },
    load(id) {
      const file = normalizePath(id.split('?')[0])
      if (!included && (file === privateDir || file.startsWith(`${privateDir}/`))) {
        this.error(`The ${mode} build must not include private/, but it reached ${file}`)
      }
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), family(mode)],
  // Relative asset paths, so a build runs from any folder (say, example.com/games/mahjitos/) or
  // straight from disk. The dev server still serves from /.
  base: './',
  // The family build writes to dist-family/ inside the project: keep the dev server from reloading
  // on it or scanning its index.html as a second app.
  optimizeDeps: { entries: ['index.html'] },
  server: { watch: { ignored: ['**/dist-family/**'] } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'private/**/*.test.ts'],
  },
}))
