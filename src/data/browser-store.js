import cvDefaults from './cv.json'
import { glossaryFor } from './localization.mjs'
import {
  collections,
  createRow,
  mergeRows,
  publicSnapshot,
  publishedProjects,
  rowKey,
  validateRow,
  workOrder,
  orderChanges,
} from './model.mjs'

const base = import.meta.env.BASE_URL
const namespace = 'actuarial-portfolio:' + base
let seedPromise, databasePromise
const localEvents = new EventTarget()
const channel =
  typeof BroadcastChannel === 'function'
    ? new BroadcastChannel(namespace)
    : null
channel?.addEventListener('message', () =>
  localEvents.dispatchEvent(new Event('change')),
)
window.addEventListener('storage', (event) => {
  if (event.key === namespace + ':change')
    localEvents.dispatchEvent(new Event('change'))
})
export function notify() {
  localEvents.dispatchEvent(new Event('change'))
  if (channel) channel.postMessage('change')
  else
    try {
      localStorage.setItem(namespace + ':change', crypto.randomUUID())
    } catch {}
}
async function readJSON(name) {
  const response = await fetch(base + 'content/' + name + '.json', {
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok)
    throw new Error('Portfolio content is unavailable. Please try again.')
  return response.json()
}
function seed() {
  if (!seedPromise)
    seedPromise = Promise.all([readJSON('records'), readJSON('sections')])
      .then(([records, sections]) => {
        const data = { ...records, sections }
        if (collections.some((k) => !Array.isArray(data[k])))
          throw new Error('The portfolio content is incomplete.')
        return data
      })
      .catch((e) => {
        seedPromise = null
        throw e
      })
  return seedPromise
}
function database() {
  if (!databasePromise)
    databasePromise = new Promise((resolve, reject) => {
      const open = indexedDB.open(namespace, 1)
      open.onupgradeneeded = () => {
        open.result.createObjectStore('changes', { keyPath: 'key' })
        open.result.createObjectStore('files')
      }
      open.onsuccess = () => resolve(open.result)
      open.onerror = () =>
        reject(
          new Error(
            'Penyimpanan peramban tidak tersedia. Izinkan situs menyimpan data untuk menggunakan Studio lokal.',
          ),
        )
    }).catch((e) => {
      databasePromise = null
      throw e
    })
  return databasePromise
}
async function get(store, key) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const source = db.transaction(store, 'readonly').objectStore(store)
    const request = key === undefined ? source.getAll() : source.get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export function extension(file, slot) {
  const types =
    slot === 'image_path'
      ? { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }
      : { 'application/pdf': 'pdf' }
  if (!types[file.type] || !file.size || file.size > 5242880)
    throw new Error(
      'Pilih berkas yang didukung, tidak kosong, dan berukuran maksimal 5 MB.',
    )
  return types[file.type]
}
async function change(kind, previous, values, files = {}, remove = false) {
  if (
    !collections.includes(kind) ||
    (!previous && kind === 'sections') ||
    (remove && kind === 'sections')
  )
    throw new Error('Operasi ini tidak tersedia untuk koleksi tersebut.')
  const [initial, db] = await Promise.all([seed(), database()])
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['changes', 'files'], 'readwrite'),
      entries = tx.objectStore('changes'),
      media = tx.objectStore('files')
    const read = entries.getAll()
    let failure, result
    read.onsuccess = () => {
      try {
        const current = mergeRows(initial, kind, read.result)
        const saved =
          previous &&
          current.find((row) => rowKey(kind, row) === rowKey(kind, previous))
        if (previous && (!saved || saved.updated_at !== previous.updated_at))
          throw new Error(
            'Entri ini berubah di tab lain. Tutup penyunting dan muat ulang sebelum menyimpan.',
          )
        if (!previous && kind === 'profile' && current.length)
          throw new Error(
            'Hanya satu profil yang dapat aktif. Sunting profil yang sudah ada.',
          )
        const row = { ...(saved || createRow(kind)), ...values }
        const key = rowKey(kind, row)
        if (!remove) {
          validateRow(kind, row)
          if (values.gallery) {
            const existing = new Set(
              (saved?.gallery || []).map((item) => item.path),
            )
            row.gallery = values.gallery.map(
              ({ path, caption, caption_en, file }) => {
                if (file) {
                  path =
                    crypto.randomUUID() + '.' + extension(file, 'image_path')
                  media.put(file, path)
                } else if (!existing.has(path)) {
                  throw new Error('Pilih gambar galeri yang valid.')
                }
                return {
                  path,
                  caption: caption.trim() || row.title,
                  caption_en:
                    caption_en?.trim() ||
                    (!caption.trim() ? row.en?.title : ''),
                }
              },
            )
          }
          for (const slot of ['image_path', 'file_path']) {
            const file = files[slot]
            if (file) {
              const path = crypto.randomUUID() + '.' + extension(file, slot)
              media.put(file, path)
              row[slot] = path
            }
          }
          row.updated_at = new Date(
            Math.max(Date.now(), (Date.parse(saved?.updated_at) || 0) + 1),
          ).toISOString()
        }
        for (const slot of ['image_path', 'file_path']) {
          if (saved?.[slot] && (remove || saved[slot] !== row[slot]))
            media.delete(saved[slot])
        }
        for (const item of saved?.gallery || []) {
          if (
            remove ||
            !row.gallery.some((current) => current.path === item.path)
          )
            media.delete(item.path)
        }
        result = remove ? null : row
        entries.put({ key, kind, row: result })
      } catch (e) {
        failure = e
        tx.abort()
      }
    }
    tx.oncomplete = () => {
      notify()
      resolve(result)
    }
    tx.onabort = () =>
      reject(
        failure ||
          tx.error ||
          new Error('Perubahan belum tersimpan. Coba lagi.'),
      )
  })
}
export const browserPortfolio = {
  publicImage(path) {
    return /^(?:alif-research\.jpeg|media\/[a-z0-9-]+\.(?:png|jpe?g|webp))$/.test(
      path,
    )
      ? base + path
      : ''
  },
  async workOrder() {
    return workOrder(await seed(), await get('changes'))
  },
  async saveWorkOrder(previous, ids) {
    const [initial, db] = await Promise.all([seed(), database()])
    return new Promise((resolve, reject) => {
      const tx = db.transaction('changes', 'readwrite')
      const store = tx.objectStore('changes')
      const read = store.getAll()
      let failure
      read.onsuccess = () => {
        try {
          for (const change of orderChanges(
            initial,
            read.result,
            previous,
            ids,
          ))
            store.put(change)
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
      tx.onabort = () => reject(failure || tx.error)
      tx.oncomplete = () => {
        notify()
        resolve()
      }
    })
  },
  async snapshot() {
    const content = await seed()
    // A browser that disables storage can still display the public seed.
    let changes = []
    try {
      changes = await get('changes')
    } catch {}
    const view = publicSnapshot(content, changes)
    const profile = view.entries.find((row) => row.collection === 'profile')
    if (profile && !profile.full_name && profile.id === content.profile[0]?.id)
      profile.full_name = content.profile[0].full_name
    const cv = changes.find((change) => change.key === 'cv:versions')
    return {
      ...view,
      versions: cv?.versions ?? cvDefaults,
      cvRevision: cv?.revision ?? null,
    }
  },
  async saveVersions(versions, revision) {
    const db = await database()
    return new Promise((resolve, reject) => {
      const tx = db.transaction('changes', 'readwrite')
      const store = tx.objectStore('changes')
      const key = 'cv:versions'
      const read = store.get(key)
      const next = crypto.randomUUID()
      let conflict = false
      read.onsuccess = () => {
        if ((read.result?.revision ?? null) !== revision) {
          conflict = true
          tx.abort()
          return
        }
        store.put({ key, versions, revision: next })
      }
      tx.onabort = () =>
        reject(
          new Error(
            conflict
              ? 'Versi CV sudah berubah di tab lain. Muat ulang sebelum menyimpan.'
              : 'CV gagal disimpan. Periksa ruang penyimpanan peramban.',
          ),
        )
      tx.oncomplete = () => {
        notify()
        resolve(next)
      }
    })
  },
  async list(kind, { page = 0, size = 20 } = {}) {
    const [initial, changes] = await Promise.all([seed(), get('changes')])
    const rows = mergeRows(initial, kind, changes)
    if (kind === 'projects')
      rows.sort((a, b) => Number(b.featured) - Number(a.featured))
    return {
      work: kind === 'projects' ? workOrder(initial, changes) : undefined,
      rows: rows.slice(page * size, (page + 1) * size),
      count: rows.length,
      glossary: glossaryFor(initial),
      projectCount:
        kind === 'metrics' ? publishedProjects(initial, changes) : undefined,
    }
  },
  save: (kind, previous, values, files) =>
    change(kind, previous, values, files),
  remove: (kind, row) => change(kind, row, {}, undefined, true),
  setPublished: (kind, row, published) => change(kind, row, { published }),
  async asset(path) {
    const blob = await get('files', path)
    if (!blob) throw new Error('Attachment unavailable in this browser.')
    return blob
  },
  subscribe(fn) {
    localEvents.addEventListener('change', fn)
    return () => localEvents.removeEventListener('change', fn)
  },
}
