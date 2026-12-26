import { defineConfig, loadEnv } from 'vite'
import tailwind from '@tailwindcss/vite'
import { mkdir, copyFile, cp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pages } from './src/routes.mjs'

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd(), '').PAGES_BASE_PATH || '/',
  build: {
    copyPublicDir: !loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL,
  },
  plugins: [
    tailwind(),
    {
      name: 'pages-entrypoints',
      async writeBundle(options) {
        const dir = resolve(options.dir || 'dist')
        if (!loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_URL) {
          const { buildCVs } = await import('./cv-build.mjs')
          await buildCVs(resolve(dir, 'cv'))
        } else {
          // Remote builds must not ship a second, stale copy of the portfolio.
          const seeds = new Set(['records', 'sections'].map(name =>
            resolve('public/content', name + '.json'),
          ))
          await cp(resolve('public'), dir, {
            recursive: true,
            filter: source => !seeds.has(source),
          })
        }
        for (const page of [...pages, 'admin']) {
          const target = resolve(dir, page)
          await mkdir(target, { recursive: true })
          await copyFile(
            resolve(dir, 'index.html'),
            resolve(target, 'index.html')
          )
        }
        await copyFile(resolve(dir, 'index.html'), resolve(dir, '404.html'))
      },
    },
  ],
}))
