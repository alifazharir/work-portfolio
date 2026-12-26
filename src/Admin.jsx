import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FilePenLine,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { portfolio } from './data/service'
import { MediaImage } from './Media'
import './studio.css'
import CVBuilder from './cv/Builder'
import WorkOrder, { OrderGrip } from './WorkOrder'
import { EnglishFields } from './EnglishFields'
import { translationDraft } from './data/localization.mjs'
import { base, safeLink } from './settings'

const labels = {
  profile: 'Profil',
  cv: 'CV Builder',
  metrics: 'Angka di beranda',
  photos: 'Foto pilihan',
  education: 'Pendidikan',
  experiences: 'Pengalaman kerja',
  projects: 'Proyek',
  publications: 'Publikasi',
  certifications: 'Sertifikasi',
  achievements: 'Prestasi',
  activities: 'Organisasi & pengabdian',
  skills: 'Keahlian',
  social_links: 'Tautan kontak',
  sections: 'Urutan bagian',
}
const illustrations = {
  grid: 'Kisi',
  survival: 'Analisis survival',
  finance: 'Keuangan',
  forecast: 'Peramalan',
  spatial: 'Peta',
  pension: 'Dana pensiun',
  pulse: 'Kardiovaskular',
  efficiency: 'Efisiensi',
  regression: 'Regresi',
  gdp: 'PDB',
}
const sectionFields = ['title', 'sort_order', 'published']
const fields = {
  highlight_label: 'Label nilai',
  start_month: 'Awal linimasa (TTTT-BB)',
  title: 'Judul',
  short_title: 'Judul kartu',
  subtitle: 'Instansi atau subjudul',
  category: 'Kategori',
  period: 'Periode atau tanggal',
  location: 'Lokasi',
  status: 'Status kegiatan',
  summary: 'Ringkasan',
  details: 'Rincian, satu paragraf per baris',
  tags: 'Keahlian atau topik, satu per baris',
  highlight: 'Sorotan',
  auto_projects: 'Hitung proyek terbit secara otomatis',
  artwork: 'Ilustrasi kartu',
  link_url: 'URL sumber',
  link_label: 'Teks tautan sumber',
  repo_url: 'URL repositori',
  demo_url: 'URL demo',
  home_limit: 'Jumlah yang tampil di beranda',
  sort_order: 'Urutan tampilan',
  published: 'Terbit',
  featured: 'Unggulan',
}
const shared = [
  'title',
  'subtitle',
  'category',
  'period',
  'location',
  'status',
  'summary',
  'details',
  'tags',
  'link_url',
  'link_label',
  'sort_order',
  'published',
]
function fieldsFor(kind, row) {
  if (kind === 'photos') return ['title', 'sort_order', 'published']
  if (kind === 'metrics')
    return ['title', 'auto_projects', 'highlight', 'sort_order', 'published']
  if (kind === 'sections')
    return ['work', 'achievements'].includes(row?.key)
      ? [...sectionFields, 'home_limit']
      : sectionFields
  if (kind === 'social_links')
    return ['title', 'link_url', 'sort_order', 'published']
  if (kind === 'profile')
    return [
      'title',
      'subtitle',
      'summary',
      'details',
      'tags',
      'link_url',
      'published',
    ]
  if (kind === 'skills')
    return ['title', 'tags', 'summary', 'link_url', 'sort_order', 'published']
  const extras = {
    activities: ['short_title'],
    projects: ['short_title', 'artwork', 'repo_url', 'demo_url', 'featured'],
    publications: ['short_title', 'artwork', 'highlight', 'featured'],
    education: ['highlight_label', 'highlight'],
    certifications: ['highlight'],
    experiences: ['start_month', 'featured'],
  }
  return [...shared.slice(0, -2), ...(extras[kind] || []), ...shared.slice(-2)]
}
const multiline = ['details', 'tags', 'summary']
const lists = ['details', 'tags']
const booleans = ['published', 'featured', 'auto_projects']
const splits = (value) =>
  value
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
function asError(error) {
  if (error?.name === 'QuotaExceededError')
    return 'Penyimpanan peramban penuh. Kurangi ukuran lampiran dan coba lagi.'
  if (
    error?.name === 'AbortError' ||
    error?.name === 'TimeoutError' ||
    error instanceof TypeError ||
    error instanceof SyntaxError ||
    error?.message === 'Portfolio content is unavailable. Please try again.' ||
    error?.message === 'The portfolio content is incomplete.'
  )
    return 'Konten belum dapat dimuat. Periksa koneksi lalu coba lagi.'
  return error?.message || 'Permintaan gagal. Coba lagi.'
}
function emptyRow(kind, row) {
  return Object.fromEntries(
    fieldsFor(kind, row).map((k) => [
      k,
      lists.includes(k)
        ? (row?.[k] || []).join('\n')
        : (row?.[k] ??
          (booleans.includes(k)
            ? false
            : k === 'sort_order'
              ? 100
              : k === 'home_limit'
                ? 3
                : k === 'artwork'
                  ? 'grid'
                  : '')),
    ]),
  )
}
function Editor({ kind, row, onClose, onSave, projectCount, glossary }) {
  const supportsGallery = [
    'experiences',
    'activities',
    'certifications',
    'achievements',
    'publications',
    'projects',
  ].includes(kind)
  const [gallery, setGallery] = useState(row?.gallery || [])
  const [values, setValues] = useState(() => emptyRow(kind, row)),
    [files, setFiles] = useState({}),
    [removed, setRemoved] = useState({}),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const [english, setEnglish] = useState(false)
  const [translations, setTranslations] = useState({})
  const [translating, setTranslating] = useState('')
  const draft = translationDraft(row, values, gallery, glossary, translations)
  const labelFor = (k) => {
    if (kind === 'profile' && k === 'title') return 'Nama tampilan'
    if (kind === 'profile' && k === 'subtitle') return 'Bidang'
    if (kind === 'metrics' && k === 'highlight') return 'Nilai angka'
    if (['certifications', 'achievements'].includes(kind) && k === 'category')
      return 'Jenis'
    if (k === 'caption') return 'Keterangan gambar'
    return fields[k]
  }
  const dialog = useRef(null)
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    return () => d.close()
  }, [])
  const set = (k, v) => setValues((prev) => ({ ...prev, [k]: v }))
  async function save(event) {
    event.preventDefault()
    if (translating) return
    setBusy(true)
    setError('')
    try {
      const data = { ...values, title: values.title.trim() }
      data.en = draft.en
      if (supportsGallery) data.gallery = draft.images
      if (!data.title) throw new Error('Isi judul terlebih dahulu.')
      for (const k of lists) if (k in data) data[k] = splits(data[k])
      for (const k of ['link_url', 'repo_url', 'demo_url']) {
        if (!(k in data)) continue
        data[k] = data[k].trim()
        if (
          (data[k] || kind === 'social_links') &&
          !safeLink(data[k], kind === 'social_links')
        )
          throw new Error(
            'Masukkan tautan HTTPS' +
              (kind === 'social_links' ? ' atau alamat mailto.' : '.'),
          )
      }
      if ('home_limit' in data) data.home_limit = Number(data.home_limit)
      if ('sort_order' in data) data.sort_order = Number(data.sort_order)
      for (const k of ['image_path', 'file_path']) if (removed[k]) data[k] = ''
      if (
        kind === 'photos' &&
        !files.image_path &&
        (!row?.image_path || removed.image_path)
      )
        throw new Error('Pilih foto sebelum menyimpan.')
      await portfolio.save(kind, row, data, files)
      onSave(
        portfolio.remote
          ? 'Tersimpan di Supabase.'
          : 'Tersimpan di peramban ini.',
      )
    } catch (e) {
      setError(asError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog
      translate="no"
      ref={dialog}
      className="editor"
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
    >
      <form className="dialog-content" onSubmit={save}>
        <div className="line-between">
          <span className="eyebrow">{labels[kind]}</span>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label="Tutup penyunting"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="editor-title">{row ? 'Sunting entri' : 'Entri baru'}</h2>
        {kind !== 'social_links' && (
          <div className="editor-language">
            <div className="filters" role="group" aria-label="Bahasa konten">
              <button
                type="button"
                aria-pressed={!english}
                disabled={!!translating}
                onClick={() => setEnglish(false)}
              >
                Teks utama
              </button>
              <button
                type="button"
                aria-pressed={english}
                disabled={!values.title.trim() || !!translating}
                onClick={() => setEnglish(true)}
              >
                Versi Inggris
              </button>
            </div>
            {!english && (
              <p>
                Tulis dalam bahasa Indonesia atau pertahankan istilah Inggris.
                Teks ini tampil apa adanya di halaman Indonesia.
              </p>
            )}
          </div>
        )}
        {english && (
          <EnglishFields
            inputs={draft.inputs}
            labelFor={labelFor}
            busy={busy}
            translating={translating}
            setTranslating={setTranslating}
            change={(id, value) =>
              setTranslations((old) => ({ ...old, [id]: value }))
            }
          />
        )}
        <fieldset
          hidden={english}
          disabled={busy || english}
          className="form-grid"
        >
          {fieldsFor(kind, row).map((k) => {
            const label = labelFor(k)
            if (k === 'highlight' && kind === 'metrics' && values.auto_projects)
              return (
                <label key={k}>
                  Jumlah proyek terbit
                  <input readOnly value={projectCount} />
                </label>
              )
            if (booleans.includes(k))
              return (
                <label key={k} className="check">
                  <input
                    type="checkbox"
                    checked={values[k]}
                    onChange={(e) => set(k, e.target.checked)}
                  />
                  {label}
                </label>
              )
            return (
              <label
                className={multiline.includes(k) || k === 'title' ? 'wide' : ''}
                key={k}
              >
                {label}
                {multiline.includes(k) ? (
                  <textarea
                    rows={3}
                    value={values[k]}
                    onChange={(e) => set(k, e.target.value)}
                  />
                ) : k === 'artwork' ? (
                  <select
                    value={values[k]}
                    onChange={(e) => set(k, e.target.value)}
                  >
                    {[
                      'grid',
                      'survival',
                      'finance',
                      'forecast',
                      'spatial',
                      'pension',
                      'pulse',
                      'efficiency',
                      'regression',
                      'gdp',
                    ].map((a) => (
                      <option key={a} value={a}>
                        {illustrations[a]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={
                      ['sort_order', 'home_limit'].includes(k)
                        ? 'number'
                        : 'text'
                    }
                    min={k === 'home_limit' ? 1 : undefined}
                    maxLength={k === 'title' ? 400 : undefined}
                    required={
                      k === 'title' ||
                      k === 'sort_order' ||
                      k === 'home_limit' ||
                      (kind === 'social_links' && k === 'link_url')
                    }
                    value={values[k]}
                    placeholder={
                      k === 'status'
                        ? 'Misalnya selesai atau sedang berjalan'
                        : undefined
                    }
                    onChange={(e) => set(k, e.target.value)}
                  />
                )}
              </label>
            )
          })}
          {!['sections', 'social_links'].includes(kind) &&
            ['image_path', 'file_path']
              .filter((k) =>
                kind === 'photos'
                  ? k === 'image_path'
                  : k === 'file_path' || kind !== 'skills',
              )
              .map((k) => (
                <div key={k} className="wide">
                  <label>
                    {k === 'image_path'
                      ? 'Gambar (WebP, JPEG, PNG)'
                      : 'Dokumen pendukung (PDF)'}{' '}
                    · maksimal 5 MB
                    <input
                      type="file"
                      accept={
                        k === 'image_path'
                          ? 'image/webp,image/jpeg,image/png'
                          : 'application/pdf'
                      }
                      onChange={(e) =>
                        setFiles((f) => ({ ...f, [k]: e.target.files[0] }))
                      }
                    />
                  </label>
                  {row?.[k] && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={!!removed[k]}
                        onChange={(e) =>
                          setRemoved((r) => ({ ...r, [k]: e.target.checked }))
                        }
                      />
                      Hapus lampiran saat ini
                    </label>
                  )}
                </div>
              ))}
          {supportsGallery && (
            <div className="wide gallery-editor">
              <label>
                Gambar galeri · maksimal 5 MB per gambar
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  multiple
                  onChange={(event) => {
                    const added = Array.from(event.target.files, (file) => ({
                      key: crypto.randomUUID(),
                      file,
                      caption: '',
                    }))
                    setGallery((items) => [...items, ...added])
                    event.target.value = ''
                  }}
                />
              </label>
              {gallery.map((item, index) => (
                <div key={item.path || item.key} className="gallery-editor-row">
                  {item.path && <MediaImage path={item.path} />}
                  <label>
                    Keterangan gambar {index + 1}
                    <input
                      value={item.caption}
                      placeholder={item.file?.name}
                      onChange={(event) =>
                        setGallery(
                          gallery.map((v, i) =>
                            i === index
                              ? { ...v, caption: event.target.value }
                              : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={'Hapus gambar galeri ' + (index + 1)}
                    className="icon-btn"
                    onClick={() =>
                      setGallery(gallery.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </fieldset>
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={onClose}
            disabled={busy}
          >
            Batal
          </button>
          <button className="btn primary" disabled={busy || !!translating}>
            {busy ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
function Manager({ kind }) {
  const [work, setWork] = useState([])
  const [ordering, setOrdering] = useState(false)
  const [rows, setRows] = useState([]),
    [count, setCount] = useState(0),
    [glossary, setGlossary] = useState(new Map()),
    [projectCount, setProjectCount] = useState(0),
    [page, setPage] = useState(0),
    [version, reload] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [editor, setEditor] = useState(undefined),
    [pending, setPending] = useState(false)
  useEffect(() => {
    if (kind === 'metrics')
      return portfolio.subscribe(() => reload((n) => n + 1))
  }, [kind])
  const sections = kind === 'sections',
    pk = sections ? 'key' : 'id',
    size = kind === 'projects' ? Number.MAX_SAFE_INTEGER : 20
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    portfolio
      .list(kind, { page, size })
      .then(({ rows: data, count, projectCount, glossary, work }) => {
        if (active) setProjectCount(projectCount ?? 0)
        if (!active) return
        setWork(work)
        setGlossary(glossary)
        setCount(count)
        setRows(data)
        if (!data.length && page > 0) setPage(page - 1)
        setLoading(false)
      })
      .catch((e) => {
        if (active) {
          setError(asError(e))
          setRows([])
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [kind, page, version, pk])
  const refresh = (msg = '') => {
    setEditor(undefined)
    setNotice(msg)
    reload((n) => n + 1)
  }
  async function moveProject(from, to) {
    if (pending || loading || from === to || to < 0 || to >= rows.length) return
    const next = rows.slice()
    next.splice(to, 0, ...next.splice(from, 1))
    let index = 0
    const ids = work.map((item) =>
      item.kind === 'projects' ? next[index++].id : item.id,
    )
    setPending(true)
    setRows(next)
    setError('')
    try {
      await portfolio.saveWorkOrder(work, ids)
      refresh(
        portfolio.remote
          ? 'Urutan proyek tersimpan di Supabase.'
          : 'Urutan proyek tersimpan di peramban ini.',
      )
    } catch (e) {
      setRows(rows)
      setNotice('')
      setError(asError(e))
    } finally {
      setPending(false)
    }
  }
  async function update(row, remove = false) {
    if (
      remove &&
      !window.confirm(
        'Hapus “' + row.title + '”? Entri ini akan dihapus dari portofolio.',
      )
    )
      return
    setPending(true)
    setError('')
    setNotice('')
    try {
      if (remove) await portfolio.remove(kind, row)
      else await portfolio.setPublished(kind, row, !row.published)
      refresh(
        remove
          ? 'Entri dihapus.'
          : row.published
            ? 'Entri dijadikan draf.'
            : portfolio.remote
              ? 'Entri diterbitkan di Supabase.'
              : 'Entri diterbitkan di peramban ini.',
      )
    } catch (e) {
      setError(asError(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="manager">
      {ordering && (
        <WorkOrder
          close={(saved) => {
            setOrdering(false)
            if (saved)
              refresh(
                portfolio.remote
                  ? 'Urutan karya tersimpan di Supabase.'
                  : 'Urutan karya tersimpan di peramban ini.',
              )
          }}
        />
      )}
      <div className="line-between">
        <h2>{labels[kind]}</h2>
        {!sections && (kind !== 'profile' || !count) && (
          <button
            className="btn primary"
            disabled={loading || pending}
            onClick={() => setEditor(null)}
          >
            <Plus size={16} />
            Tambah entri
          </button>
        )}
      </div>
      {sections && (
        <p>
          Angka urutan yang lebih kecil tampil lebih dulu. Atur jumlah kartu
          awal di Karya pilihan dan Prestasi.
        </p>
      )}
      {['projects', 'publications'].includes(kind) && (
        <p>
          {kind === 'projects'
            ? 'Seret enam titik untuk mengurutkan proyek. Urutan otomatis tersimpan. Status unggulan mengikuti posisi. Untuk menggeser publikasi juga, pilih Atur urutan.'
            : 'Karya unggulan tampil lebih dulu. Urutan tampilan berlaku untuk proyek dan publikasi sekaligus.'}
          <button
            className="btn secondary order-open"
            disabled={pending || loading}
            onClick={() => setOrdering(true)}
          >
            Atur urutan
          </button>
        </p>
      )}
      {kind === 'certifications' && (
        <p>Semua sertifikasi yang diterbitkan tampil di beranda.</p>
      )}
      {kind === 'achievements' && (
        <p>
          Prestasi diurutkan dari angka terkecil. Atur jumlah yang tampil di
          beranda melalui Urutan bagian.
        </p>
      )}
      <div className="line-between meta-line">
        <span>{loading ? 'Memuat entri…' : count + ' entri'}</span>
        <button
          className="text-link"
          disabled={pending || loading}
          onClick={() => refresh()}
        >
          Muat ulang
        </button>
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!loading && !error && !rows.length && <p>Belum ada entri.</p>}
      <div className={kind === 'projects' ? 'project-rows' : undefined}>
        {rows.map((row, i) => (
          <article className="admin-row" key={row[pk]}>
            {kind === 'projects' && rows.length > 1 && (
              <OrderGrip
                inline
                title={row.title}
                i={i}
                busy={pending || loading}
                move={moveProject}
              />
            )}
            <div>
              <div className="micro">
                {row.published ? 'Terbit' : 'Draf'} · Urutan {row.sort_order}
                {sections &&
                  ['work', 'achievements'].includes(row.key) &&
                  ' · Batas beranda ' + (row.home_limit ?? 3)}
                {row.featured &&
                  ['projects', 'publications'].includes(kind) &&
                  ' · Unggulan'}
              </div>
              <h3>{row.title}</h3>
              {kind === 'metrics' && (
                <small>
                  {row.auto_projects
                    ? projectCount + ' · Otomatis'
                    : row.highlight + ' · Manual'}
                </small>
              )}
            </div>
            <div className="row-tools">
              <button
                className="icon-btn"
                aria-label={'Sunting ' + row.title}
                disabled={pending || loading}
                onClick={() => setEditor(row)}
              >
                <FilePenLine size={16} />
              </button>
              <button
                className="icon-btn"
                aria-label={
                  (row.published ? 'Jadikan draf ' : 'Terbitkan ') + row.title
                }
                disabled={pending || loading}
                onClick={() => update(row)}
              >
                {row.published ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              {!sections && (
                <button
                  className="icon-btn"
                  aria-label={'Hapus ' + row.title}
                  disabled={pending || loading}
                  onClick={() => update(row, true)}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      {count > size && (
        <div className="form-actions">
          <button disabled={!page || loading} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </button>
          <button
            disabled={(page + 1) * size >= count || loading}
            onClick={() => setPage(page + 1)}
          >
            Berikutnya
          </button>
        </div>
      )}
      {editor !== undefined && (
        <Editor
          kind={kind}
          row={editor}
          glossary={glossary}
          projectCount={projectCount}
          onClose={() => setEditor(undefined)}
          onSave={refresh}
        />
      )}
    </section>
  )
}
import StudioAccess, { signOut } from './StudioAccess'
export default function Admin(props) {
  const studio = <Studio {...props} />
  return portfolio.remote ? <StudioAccess>{studio}</StudioAccess> : studio
}
function Studio({ theme }) {
  const [kind, setKind] = useState('experiences')
  useEffect(() => {
    document.documentElement.lang = 'id'
    document.title = portfolio.remote
      ? 'Studio portofolio'
      : 'Studio portofolio · Pratinjau lokal'
  }, [])
  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href={base}>
            Studio portofolio
          </a>
          <div className="nav-tools">
            <a href={base} className="text-link">
              <ArrowLeft size={15} />
              Portofolio
            </a>
            {portfolio.remote && (
              <button className="text-link" onClick={signOut}>
                Keluar
              </button>
            )}
            {theme}
          </div>
        </div>
      </header>
      <main className="wrap admin-main" translate="no">
        <div className="studio-heading">
          <span className="eyebrow">
            <i />
            {portfolio.remote ? 'Supabase' : 'Pratinjau lokal'}
          </span>
          <h1>Studio portofolio</h1>
          <p>
            {portfolio.remote ? (
              'Konten yang diterbitkan dapat dilihat semua pengunjung.'
            ) : (
              <>
                Perubahan dan unggahan tersimpan di peramban ini. Saat kamu
                menerbitkan konten, hanya pratinjau lokal yang diperbarui.
              </>
            )}
          </p>
        </div>
        <div className="studio">
          <nav aria-label="Koleksi konten">
            {Object.entries(labels).map(([k, v]) => (
              <button
                key={k}
                aria-current={k === kind ? 'page' : undefined}
                onClick={() => setKind(k)}
              >
                {v}
              </button>
            ))}
          </nav>
          {kind === 'cv' ? <CVBuilder /> : <Manager key={kind} kind={kind} />}
        </div>
      </main>
    </>
  )
}
