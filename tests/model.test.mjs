import test from 'node:test'
import {
  displayRow,
  glossaryFor,
  translationDraft,
  upgradeRow,
} from '../src/data/localization.mjs'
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
  workOrder,
  orderChanges,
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
test('all published media have local files, captions and English translations', async () => {
  const media = new URL('../public/media/', import.meta.url)
  const files = new Set(await readdir(media))
  const used = new Set()
  for (const row of publicSnapshot(seed, []).entries) {
    const gallery = row.gallery || []
    const paths = gallery.map((item) => item.path)
    assert.equal(new Set(paths).size, paths.length)
    for (const item of gallery) {
      assert.ok(item.caption.trim())
      assert.ok(item.caption_en?.trim())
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

test('editing the main text preserves English and invalidates only changed translations', () => {
  const record = {
    title: 'Magang',
    summary: 'Ringkasan',
    tags: ['Klaim', 'Angka'],
    en: {
      title: 'Internship',
      summary: 'Summary',
      tags: ['Claims', 'Numbers'],
    },
  }
  const glossary = glossaryFor(seed)
  const values = {
    title: 'Research',
    summary: 'Ringkasan',
    tags: 'Angka\nProjects\nKlaim',
    category: 'Proyek terapan',
  }
  const gallery = [{ path: 'a', caption: 'Laporan' }]
  const draft = translationDraft(record, values, gallery, glossary, {})
  assert.deepEqual(draft.en, {
    summary: 'Summary',
    tags: ['Numbers', 'Projects', 'Claims'],
    category: 'Applied project',
  })
  const manual = Object.fromEntries(
    draft.inputs
      .filter((i) => ['category', 'caption'].includes(i.key))
      .map((i) => [i.id, i.key === 'category' ? '' : 'Report']),
  )
  const corrected = translationDraft(record, values, gallery, glossary, manual)
  const saved = {
    ...values,
    tags: values.tags.split('\n'),
    gallery: corrected.images,
    en: corrected.en,
  }
  assert.equal(displayRow(saved, 'id').title, 'Research')
  assert.equal(displayRow(saved, 'id').gallery[0].caption, 'Laporan')
  assert.equal(displayRow(saved, 'en').gallery[0].caption, 'Report')
  assert.equal(displayRow(saved, 'en').title, 'Research')
  assert.equal(displayRow(saved, 'en').category, 'Proyek terapan')
  assert.equal(displayRow(saved, 'en').summary, 'Summary')
  assert.equal(
    translationDraft(saved, values, corrected.images, glossary, {}).en.category,
    undefined,
  )
})
test('legacy browser data keeps local edits, links, lists and captions', () => {
  const initial = {
    title: 'Proyek',
    summary: 'Ringkasan',
    tags: ['Klaim', 'Angka'],
    en: { title: 'Project', summary: 'Summary', tags: ['Claims', 'Numbers'] },
    gallery: [{ path: 'a', caption: 'Laporan', caption_en: 'Report' }],
  }
  const original = {
    title: 'Project',
    summary: 'Research',
    tags: ['Numbers', 'Projects'],
    gallery: [
      { path: 'a', caption: 'Report' },
      { path: 'b', caption: 'Tools' },
    ],
    link_url: 'https://example.com',
  }
  const row = upgradeRow(original, initial)
  assert.equal(row.title, 'Proyek')
  assert.equal(row.summary, 'Research')
  assert.deepEqual(row.tags, ['Angka', 'Projects'])
  assert.equal(row.gallery[0].caption, 'Laporan')
  assert.equal(row.gallery[1].caption, 'Tools')
  assert.equal(displayRow(row, 'en').title, original.title)
  assert.deepEqual(displayRow(row, 'en').tags, original.tags)
  assert.equal(row.link_url, original.link_url)
  assert.equal(upgradeRow(row, initial), row)
  assert.equal(upgradeRow(original).title, original.title)
})
test('opening and saving any bundled entry keeps both language variants', () => {
  const glossary = glossaryFor(seed)
  for (const row of Object.values(seed).flat()) {
    const values = { ...row }
    for (const key of ['details', 'tags'])
      if (key in values) values[key] = values[key].join('\n')
    const draft = translationDraft(row, values, row.gallery || [], glossary, {})
    assert.deepEqual(draft.en, row.en, row.title)
    assert.deepEqual(draft.images, row.gallery || [], row.title)
  }
})

test('reordering preserves featured slots, handles drafts and rejects stale orders', () => {
  const before = workOrder(seed, [])
  const ids = before.map((r) => r.id).reverse()
  const changes = orderChanges(seed, [], before, ids)
  const after = workOrder(seed, changes)
  assert.deepEqual(
    after.map((r) => r.id),
    ids,
  )
  assert.deepEqual(
    after.map((r) => r.featured),
    before.map((r) => r.featured),
  )
  assert.throws(() => orderChanges(seed, changes, before, ids))
  assert.throws(() => orderChanges(seed, [], before, ids.slice(1)))
  const draft = { ...seed.projects[0], published: false }
  const modified = [
    { kind: 'projects', key: rowKey('projects', draft), row: draft },
  ]
  const ordered = orderChanges(seed, modified, workOrder(seed, modified), ids)
  assert.equal(
    workOrder(seed, [...modified, ...ordered]).find((r) => r.id === draft.id)
      .published,
    false,
  )
})
