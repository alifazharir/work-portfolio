import { upgradeRow } from './localization.mjs'
export const grouping = {
  profile: 'about',
  metrics: 'about',
  photos: 'about',
  education: 'about',
  experiences: 'experience',
  projects: 'work',
  publications: 'work',
  certifications: 'recognition',
  achievements: 'achievements',
  skills: 'skills',
  activities: 'activities',
  social_links: 'contact',
}
export const collections = [...Object.keys(grouping), 'sections']
export function rowKey(kind, row) {
  return kind + ':' + (kind === 'sections' ? row.key : row.id)
}
export function safeLink(value, email = false) {
  if (!value) return ''
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || (email && url.protocol === 'mailto:'))
      return url.href
  } catch {}
  return ''
}
export function mergeRows(seed, kind, changes) {
  const map = new Map(seed[kind].map((row) => [rowKey(kind, row), row]))
  changes
    .filter((change) => change.kind === kind)
    .forEach((change) => {
      if (change.row) {
        // Preserve local edits from before achievements had a separate section.
        const row = upgradeRow(change.row, map.get(change.key))
        if (kind === 'achievements' && row.section_key === 'recognition')
          map.set(change.key, { ...row, section_key: 'achievements' })
        else if (
          kind === 'sections' &&
          !change.row.en &&
          row.key === 'recognition' &&
          row.title === 'Credentials & achievements'
        )
          map.set(change.key, {
            ...row,
            title: 'Sertifikasi',
            en: { title: 'Certifications' },
          })
        else map.set(change.key, row)
      } else map.delete(change.key)
    })
  return [...map.values()].sort(
    (a, b) =>
      a.sort_order - b.sort_order ||
      rowKey(kind, a).localeCompare(rowKey(kind, b)),
  )
}
export function publishedProjects(seed, changes) {
  return mergeRows(seed, 'projects', changes).filter((row) => row.published)
    .length
}

export function publicSnapshot(seed, changes) {
  const projectCount = publishedProjects(seed, changes)
  const sections = mergeRows(seed, 'sections', changes).filter(
    (row) => row.published,
  )
  const visible = new Set(sections.map((s) => s.key))
  const entries = Object.keys(grouping)
    .flatMap((kind) =>
      mergeRows(seed, kind, changes)
        .filter(
          (row) =>
            row.published &&
            visible.has(row.section_key) &&
            (kind !== 'social_links' || safeLink(row.link_url, true)),
        )
        .map((row) => ({ ...row, collection: kind })),
    )
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
  for (const row of entries) {
    if (row.collection === 'metrics' && row.auto_projects)
      row.highlight = String(projectCount)
  }
  return {
    sections: sections.filter((s) =>
      entries.some((r) => r.section_key === s.key),
    ),
    entries,
  }
}
export function createRow(kind) {
  if (!(kind in grouping)) throw new Error('Koleksi konten tidak dikenal.')
  return {
    id: crypto.randomUUID(),
    en: {},
    section_key: grouping[kind],
    title: '',
    short_title: '',
    subtitle: '',
    category: '',
    period: '',
    location: '',
    status: '',
    summary: '',
    details: [],
    tags: [],
    highlight: '',
    link_url: '',
    repo_url: '',
    demo_url: '',
    artwork: 'grid',
    image_path: '',
    file_path: '',
    featured: false,
    published: false,
    sort_order: 100,
  }
}
export function validateRow(kind, row) {
  if ((row.en?.title?.length ?? 0) > 400)
    throw new Error('Judul Inggris maksimal 400 karakter.')
  if (!row.title.trim() || row.title.length > 400)
    throw new Error('Isi judul sepanjang 1 hingga 400 karakter.')
  if (
    !Number.isSafeInteger(row.sort_order) ||
    Math.abs(row.sort_order) > 2147483647
  )
    throw new Error('Gunakan bilangan bulat untuk urutan tampilan.')
  if (
    kind === 'metrics' &&
    !row.auto_projects &&
    !/^\d+(?:[.,]\d+)?(?:[+%])?$/.test(row.highlight)
  )
    throw new Error('Masukkan angka, boleh diikuti tanda + atau %.')
  if (kind === 'sections') {
    if (
      row.home_limit != null &&
      (!Number.isSafeInteger(row.home_limit) || row.home_limit < 1)
    )
      throw new Error(
        'Masukkan bilangan bulat positif untuk batas tampilan di beranda.',
      )
    return
  }
  for (const key of ['link_url', 'repo_url', 'demo_url']) {
    if (
      (row[key] || (key === 'link_url' && kind === 'social_links')) &&
      !safeLink(row[key], kind === 'social_links')
    )
      throw new Error('Gunakan tautan HTTPS atau tautan kontak mailto.')
  }
}

export function workOrder(seed, changes) {
  return ['projects', 'publications']
    .flatMap((kind) =>
      mergeRows(seed, kind, changes).map(
        ({
          id,
          title,
          short_title,
          featured,
          sort_order,
          updated_at,
          published,
        }) => ({
          id,
          title: short_title || title,
          featured,
          sort_order,
          updated_at,
          published,
          kind,
        }),
      ),
    )
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.sort_order - b.sort_order ||
        a.id.localeCompare(b.id),
    )
}

export function orderChanges(seed, changes, previous, ids) {
  const current = workOrder(seed, changes)
  if (
    current.length !== previous.length ||
    current.some(
      (row, i) =>
        row.id !== previous[i].id || row.updated_at !== previous[i].updated_at,
    )
  )
    throw new Error(
      'Daftar karya berubah di tab lain. Batalkan dan buka kembali pengaturan urutan.',
    )
  const byId = new Map(
    ['projects', 'publications'].flatMap((kind) =>
      mergeRows(seed, kind, changes).map((row) => [row.id, { kind, row }]),
    ),
  )
  if (
    ids.length !== current.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !byId.has(id))
  )
    throw new Error('Daftar karya tidak lengkap.')
  return ids.flatMap((id, i) => {
    const { kind, row } = byId.get(id)
    const featured = current[i].featured
    const sort_order = (i + 1) * 10
    if (row.featured === featured && row.sort_order === sort_order) return []
    const updated_at = new Date(
      Math.max(Date.now(), (Date.parse(row.updated_at) || 0) + 1),
    ).toISOString()
    return [
      {
        key: rowKey(kind, row),
        kind,
        row: { ...row, featured, sort_order, updated_at },
      },
    ]
  })
}
