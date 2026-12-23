import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { publicSnapshot } from './src/data/model.mjs'
import { cvContent, filename } from './src/cv/content.mjs'
import { renderPdf } from './src/cv/pdf.mjs'

const json = async (path) => JSON.parse(await readFile(path, 'utf8'))
async function loadFonts() {
  if (!process.env.WINDIR) return
  const fonts = await Promise.all(
    ['times', 'timesbd', 'timesi'].map((name) =>
      readFile(join(process.env.WINDIR, 'Fonts', name + '.ttf')),
    ),
  )
  return { fonts, kit: (await import('@pdf-lib/fontkit')).default }
}
export async function buildCVs(out) {
  const versions = await json('src/data/cv.json')
  const { entries } = publicSnapshot(
    {
      ...(await json('public/content/records.json')),
      sections: await json('public/content/sections.json'),
    },
    [],
  )
  const hashes = {}
  const cache = await json('cv-assets/index.json').catch(() => ({}))
  await mkdir(out, { recursive: true })
  let fonts
  for (const version of versions) {
    for (const lang of ['id', 'en']) {
      const data = cvContent(version, entries, lang)
      const file = filename(version, lang)
      const path = join(out, file)
      hashes[file] = createHash('sha256')
        .update(JSON.stringify(data))
        .digest('hex')
      if (out !== 'cv-assets' && cache[file] === hashes[file]) {
        await copyFile(join('cv-assets', file), path)
      } else {
        fonts ??= await loadFonts()
        await writeFile(path, await renderPdf(data, version.name, fonts))
      }
    }
  }
  await writeFile(
    join(out, 'index.json'),
    JSON.stringify(hashes, null, 2) + '\n',
  )
}
