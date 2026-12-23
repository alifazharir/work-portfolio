import { defineConfig, loadEnv } from 'vite'
import tailwind from '@tailwindcss/vite'
import { mkdir, copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pages } from './src/routes.mjs'

export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, process.cwd(), '').PAGES_BASE_PATH || '/',
  plugins: [
    tailwind(),
    {
      name: 'pages-entrypoints',
      async writeBundle(options) {
        const dir = resolve(options.dir || 'dist')
        const { buildCVs } = await import('./cv-build.mjs')
        await buildCVs(resolve(dir, 'cv'))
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
