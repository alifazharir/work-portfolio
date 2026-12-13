import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import {
  collections,
  createRow,
  grouping,
  mergeRows,
  publicSnapshot,
  rowKey,
  safeLink,
  validateRow,
} from '../src/data/model.mjs'
const json = async (name) =>
  JSON.parse(
    await readFile(
      new URL('../public/content/' + name + '.json', import.meta.url),
      'utf8',
    ),
  )
const seed = { ...(await json('records')), sections: await json('sections') }
test('every JSON collection has stable IDs, valid references, and compatible record fields', () => {
  const ids = new Set()
  for (const kind of collections) {
    assert.ok(Array.isArray(seed[kind]))
    for (const row of seed[kind]) {
      validateRow(kind, row)
      if (kind === 'sections') continue
      assert.ok(!ids.has(row.id))
      ids.add(row.id)
      assert.equal(row.section_key, grouping[kind])
      assert.ok(seed.sections.some((s) => s.key === row.section_key))
      for (const k of Object.keys(createRow(kind))) assert.ok(k in row, k)
    }
  }
  assert.equal(seed.profile.length, 1)
})
test('all published media have local files, captions and Indonesian translations', async () => {
  const catalog = await json('id')
  const media = new URL('../public/media/', import.meta.url)
  const files = new Set(await readdir(media))
  const used = new Set()
  for (const row of publicSnapshot(seed, []).entries) {
    const gallery = row.gallery || []
    const paths = gallery.map((item) => item.path)
    assert.equal(new Set(paths).size, paths.length)
    for (const item of gallery) {
      assert.ok(item.caption.trim())
      assert.ok(catalog[item.caption], item.caption)
    }
    if (row.image_path) paths.push(row.image_path)
    for (const path of paths) {
      assert.match(
        path,
        /^(alif-research\.jpeg|media\/[a-z0-9-]+\.(?:png|jpe?g|webp))$/,
      )
      const file = await readFile(new URL('../public/' + path, import.meta.url))
      assert.ok(file.length > 0 && file.length <= 5 * 1024 * 1024, path)
      if (path.startsWith('media/')) used.add(path.slice(6))
    }
    if (row.institution_logo) {
      assert.match(
        row.institution_logo,
        /^[a-z0-9-]+\.(?:svg|jpe?g|png|webp)$/i,
      )
      await readFile(
        new URL('../public/icons/' + row.institution_logo, import.meta.url),
      )
    }
  }
  assert.deepEqual(used, files)
})
test('published snapshot excludes drafts, hidden sections, and empty collections', () => {
  const p = seed.projects[0],
    section = seed.sections.find((s) => s.key === 'experience')
  const changes = [
    {
      kind: 'projects',
      key: rowKey('projects', p),
      row: { ...p, published: false },
    },
    {
      kind: 'sections',
      key: rowKey('sections', section),
      row: { ...section, published: false },
    },
  ]
  const view = publicSnapshot({ ...seed, social_links: [] }, changes)
  assert.ok(
    !view.entries.some((r) => r.id === p.id || r.section_key === 'experience'),
  )
  assert.ok(
    !view.sections.some((s) => ['contact', 'experience'].includes(s.key)),
  )
  assert.equal(
    view.entries.filter((r) => r.collection === 'publications').length,
    2,
  )
})
test('local deletion and ordering compose without mutating the source files', () => {
  const a = seed.experiences[0],
    b = seed.experiences.at(-1)
  const changes = [
    { kind: 'experiences', key: rowKey('experiences', a), row: null },
    {
      kind: 'experiences',
      key: rowKey('experiences', b),
      row: { ...b, sort_order: -1 },
    },
  ]
  assert.equal(mergeRows(seed, 'experiences', changes)[0].id, b.id)
  assert.equal(
    mergeRows(seed, 'experiences', changes).length,
    seed.experiences.length - 1,
  )
  assert.ok(seed.experiences.some((r) => r.id === a.id))
})
test('links and required fields are validated at the service boundary', () => {
  assert.equal(safeLink('javascript:alert(0)'), '')
  assert.equal(safeLink('mailto:hello@example.org'), '')
  assert.ok(safeLink('mailto:hello@example.org', true))
  const row = { ...createRow('social_links'), title: 'Email' }
  assert.throws(() => validateRow('social_links', row))
  row.link_url = 'mailto:hello@example.org'
  assert.doesNotThrow(() => validateRow('social_links', row))
  assert.throws(() => validateRow('social_links', { ...row, sort_order: 0.5 }))
})
