import { createClient } from '@supabase/supabase-js'
import { browserPortfolio, extension, notify } from './browser-store'
import { glossaryFor } from './localization.mjs'
import {
  collections,
  createRow,
  mergeRows,
  orderChanges,
  publicSnapshot,
  publishedProjects,
  rowKey,
  validateRow,
  workOrder,
} from './model.mjs'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const remote = Boolean(url || key)
if (remote && (!url || !key?.startsWith('sb_publishable_'))) {
  throw new Error('Periksa URL dan publishable key Supabase.')
}
export const client = remote
  ? createClient(url, key, { auth: { flowType: 'pkce' } })
  : null
const bucket = client?.storage.from('portfolio-media')
const table = () => client.from('portfolio_items')
async function result(request) {
  const { data, error } = await request
  if (error) throw new Error(error.message)
  return data
}
async function read() {
  const content = Object.fromEntries(collections.map((k) => [k, []]))
  let versions = [],
    cvRevision = null
  for (let start = 0; ; start += 200) {
    const rows = await result(
      table()
        .select('*')
        .order('key')
        .range(start, start + 199),
    )
    for (const { kind, body, revision } of rows) {
      if (kind === 'cv') {
        versions = body
        cvRevision = revision
      } else content[kind].push({ ...body, updated_at: revision })
    }
    if (rows.length < 200) break
  }
  return { content, versions, cvRevision }
}
async function write(kind, id, body, previous) {
  const revision = crypto.randomUUID()
  let request
  if (!previous) request = table().insert({ key: id, kind, body, revision })
  else {
    request = body ? table().update({ body, revision }) : table().delete()
    request = request.eq('key', id).eq('revision', previous)
  }
  const rows = await result(request.select('key'))
  if (!rows.length)
    throw new Error(
      'Entri sudah berubah atau akses ditolak. Muat ulang Studio.',
    )
  notify()
  return revision
}
function paths(row) {
  return [
    row?.image_path,
    row?.file_path,
    ...(row?.gallery || []).map((i) => i.path),
  ].filter((path) => path?.startsWith('uploads/'))
}
async function cleanup(items) {
  if (!items.length) return
  const { error } = await bucket.remove(items)
  if (error) console.warn('Pembersihan lampiran tertunda', error.message)
}
async function change(kind, previous, values, files = {}, remove = false) {
  if (
    !collections.includes(kind) ||
    (kind === 'sections' && (!previous || remove))
  )
    throw new Error('Operasi tidak tersedia.')
  const row = { ...(previous || createRow(kind)), ...values }
  delete row.updated_at
  const added = []
  async function upload(file, slot) {
    const path = 'uploads/' + crypto.randomUUID() + '.' + extension(file, slot)
    await result(bucket.upload(path, file))
    added.push(path)
    return path
  }
  let revision
  try {
    if (!remove) {
      validateRow(kind, row)
      for (const slot of ['image_path', 'file_path'])
        if (files[slot]) row[slot] = await upload(files[slot], slot)
      if (values.gallery) {
        row.gallery = []
        for (const { file, path, caption, caption_en } of values.gallery)
          row.gallery.push({
            path: file ? await upload(file, 'image_path') : path,
            caption,
            caption_en,
          })
      }
    }
    revision = await write(
      kind,
      rowKey(kind, row),
      remove ? null : row,
      previous?.updated_at,
    )
  } catch (error) {
    // A network timeout may follow a successful commit. Only remove unreferenced uploads.
    if (added.length) {
      try {
        const saved = await result(
          table().select('body').eq('key', rowKey(kind, row)).maybeSingle(),
        )
        await cleanup(
          added.filter((path) => !paths(saved?.body).includes(path)),
        )
      } catch {}
    }
    throw error
  }
  await cleanup(
    paths(previous).filter((path) => remove || !paths(row).includes(path)),
  )
  return remove ? null : { ...row, updated_at: revision }
}
const cloud = {
  remote: true,
  publicImage: browserPortfolio.publicImage,
  subscribe: browserPortfolio.subscribe,
  asset: (path) => result(bucket.download(path)),
  async snapshot() {
    const { content, versions, cvRevision } = await read()
    return { ...publicSnapshot(content, []), versions, cvRevision }
  },
  async list(kind, { page = 0, size = 20 } = {}) {
    const { content } = await read()
    const rows = mergeRows(content, kind, [])
    if (kind === 'projects')
      rows.sort((a, b) => Number(b.featured) - Number(a.featured))
    return {
      rows: rows.slice(page * size, (page + 1) * size),
      count: rows.length,
      glossary: glossaryFor(content),
      work: kind === 'projects' ? workOrder(content, []) : undefined,
      projectCount: publishedProjects(content, []),
    }
  },
  async workOrder() {
    return workOrder((await read()).content, [])
  },
  async saveWorkOrder(previous, ids) {
    const { content } = await read()
    const changes = orderChanges(content, [], previous, ids).map(
      ({ key, row }) => ({
        key,
        sort_order: row.sort_order,
        featured: row.featured,
      }),
    )
    const expected = Object.fromEntries(
      previous.map((r) => [rowKey(r.kind, r), r.updated_at]),
    )
    await result(client.rpc('portfolio_reorder', { expected, changes }))
    notify()
  },
  saveVersions: (versions, revision) =>
    write('cv', 'cv:versions', versions, revision),
  save: (kind, prev, values, files) => change(kind, prev, values, files),
  remove: (kind, row) => change(kind, row, {}, undefined, true),
  setPublished: (kind, row, published) => change(kind, row, { published }),
}
export const portfolio = remote ? cloud : browserPortfolio
