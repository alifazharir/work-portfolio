// Content is authored in Indonesian or left in its original language.
// Only explicit English equivalents may replace it on the public site.
export const textFields = [
  'title',
  'short_title',
  'subtitle',
  'category',
  'period',
  'location',
  'status',
  'summary',
  'details',
  'tags',
  'link_label',
  'highlight_label',
]

export function displayRow(row, lang) {
  if (lang !== 'en') return row
  const result = { ...row }
  for (const field of textFields) {
    const value = row.en?.[field]
    if (value?.length) result[field] = value
  }
  if (row.gallery)
    result.gallery = row.gallery.map((item) => ({
      ...item,
      caption: item.caption_en || item.caption,
    }))
  return result
}

// Old browser overrides stored the complete English record. Restore the
// corresponding ID text for unchanged fields only, preserving original edits.
export function upgradeRow(row, original) {
  if (row.en) return row
  const upgraded = { ...row, en: {} }
  for (const [key, english] of Object.entries(original?.en || {})) {
    const value = row[key]
    if (Array.isArray(value) && Array.isArray(english)) {
      upgraded[key] = value.map(
        (line) => original[key][english.indexOf(line)] ?? line,
      )
      if (value.some((v, i) => v !== upgraded[key][i])) upgraded.en[key] = value
    } else if (value === english) {
      upgraded[key] = original[key]
      upgraded.en[key] = english
    }
  }
  if (row.gallery)
    upgraded.gallery = row.gallery.map((item) => {
      const match = original?.gallery?.find(
        (v) => v.path === item.path && v.caption_en === item.caption,
      )
      return match
        ? { ...item, caption: match.caption, caption_en: item.caption }
        : item
    })
  return upgraded
}

// Reuse only unambiguous, reviewed ID → EN pairs. No free text is sent out.
export function glossaryFor(seed) {
  const phrases = new Map()
  function add(id, en) {
    if (!id || !en || id === en) return
    phrases.set(id, phrases.has(id) && phrases.get(id) !== en ? null : en)
  }
  for (const row of Object.values(seed).flat()) {
    for (const [key, en] of Object.entries(row.en || {})) {
      if (Array.isArray(en)) en.forEach((v, i) => add(row[key][i], v))
      else add(row[key], en)
    }
    for (const image of row.gallery || []) add(image.caption, image.caption_en)
  }
  return phrases
}

const lines = (value) =>
  value
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)

// The source is part of the key so an old translation cannot silently
// replace a newly typed English title or a different paragraph.
export function translationDraft(row, values, gallery, glossary, overrides) {
  const inputs = []
  const en = { ...row?.en }
  function field(key, source, known, index, identity = index) {
    if (!source) return ''
    const id = JSON.stringify([key, source, identity])
    const value =
      overrides[id] ??
      (known === source ? '' : known) ??
      glossary.get(source) ??
      ''
    inputs.push({ id, key, source, value, index })
    return value.trim() || source
  }
  for (const key of textFields) {
    if (!(key in values)) continue
    delete en[key]
    const old = row?.[key]
    if (key === 'details' || key === 'tags') {
      const source = lines(values[key])
      const result = source.map((line, i) => {
        const j = old?.[i] === line ? i : old?.indexOf(line)
        const known = j >= 0 ? (row.en?.[key]?.[j] ?? '') : undefined
        return field(key, line, known, i)
      })
      if (result.some((v, i) => v !== source[i])) en[key] = result
    } else {
      const source = values[key].trim()
      const known = source === old ? (row.en?.[key] ?? '') : undefined
      const result = field(key, source, known)
      if (result !== source) en[key] = result
    }
  }
  const images = gallery.map((item, i) => {
    const original = row?.gallery?.find(
      (v) => v.path === item.path && item.path,
    )
    const source = item.caption.trim()
    const known =
      original?.caption === source ? (original.caption_en ?? '') : undefined
    const value = field('caption', source, known, i, item.path || item.key)
    return { ...item, caption_en: value !== source ? value : '' }
  })
  return { en, images, inputs }
}
