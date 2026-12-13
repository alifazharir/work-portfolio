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
import { base, safeLink } from './settings'

const labels = {
  profile: 'Profile',
  metrics: 'Homepage numbers',
  photos: 'Featured photos',
  education: 'Education',
  experiences: 'Experience',
  projects: 'Projects',
  publications: 'Publications',
  certifications: 'Certifications',
  achievements: 'Achievements',
  activities: 'Organizations & service',
  skills: 'Skills',
  social_links: 'Contact links',
  sections: 'Section order',
}
const sectionFields = ['title', 'sort_order', 'published']
const fields = {
  highlight_label: 'Grade label',
  start_month: 'Timeline start (YYYY-MM)',
  title: 'Title',
  short_title: 'Card title',
  subtitle: 'Organization or subtitle',
  category: 'Category',
  period: 'Period or date',
  location: 'Location',
  status: 'Activity status',
  summary: 'Summary',
  details: 'Details, one paragraph per line',
  tags: 'Skills or topics, one per line',
  highlight: 'Homepage fact',
  artwork: 'Card illustration',
  link_url: 'Resource URL',
  link_label: 'Resource link text',
  repo_url: 'Repository URL',
  demo_url: 'Demo URL',
  home_limit: 'Items shown on homepage',
  sort_order: 'Display order',
  published: 'Published',
  featured: 'Featured',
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
    return ['title', 'highlight', 'sort_order', 'published']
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
const booleans = ['published', 'featured']
const splits = (value) =>
  value
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
const asError = (e) => e?.message || 'The request failed. Please try again.'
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
function Editor({ kind, row, onClose, onSave }) {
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
  const dialog = useRef(null)
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    return () => d.close()
  }, [])
  const set = (k, v) => setValues((prev) => ({ ...prev, [k]: v }))
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = { ...values, title: values.title.trim() }
      if (supportsGallery) data.gallery = gallery
      if (!data.title) throw new Error('Enter a title.')
      for (const k of lists) if (k in data) data[k] = splits(data[k])
      for (const k of ['link_url', 'repo_url', 'demo_url']) {
        if (!(k in data)) continue
        data[k] = data[k].trim()
        if (
          (data[k] || kind === 'social_links') &&
          !safeLink(data[k], kind === 'social_links')
        )
          throw new Error(
            'Enter an HTTPS link' +
              (kind === 'social_links' ? ' or mailto address.' : '.'),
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
        throw new Error('Choose a photo before saving.')
      await portfolio.save(kind, row, data, files)
      onSave('Saved in this browser.')
    } catch (e) {
      setError(asError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog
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
            aria-label="Close editor"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="editor-title">{row ? 'Edit entry' : 'New entry'}</h2>
        <fieldset disabled={busy} className="form-grid">
          {fieldsFor(kind, row).map((k) => {
            const label =
              kind === 'profile' && k === 'title'
                ? 'Display name'
                : kind === 'profile' && k === 'subtitle'
                  ? 'Discipline'
                  : kind === 'metrics' && k === 'highlight'
                    ? 'Numeric value'
                    : ['certifications', 'achievements'].includes(kind) &&
                        k === 'category'
                      ? 'Type / Jenis'
                      : fields[k]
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
                      <option key={a}>{a}</option>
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
                        ? 'e.g. Ongoing, completed, planned'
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
                      ? 'Image (WebP, JPEG, PNG)'
                      : 'Supporting document (PDF)'}{' '}
                    · 5 MB maximum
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
                      Remove existing attachment
                    </label>
                  )}
                </div>
              ))}
          {supportsGallery && (
            <div className="wide gallery-editor">
              <label>
                Gallery images · up to 5 MB each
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
                    Caption {index + 1}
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
                    aria-label={'Remove gallery image ' + (index + 1)}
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
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
function Manager({ kind }) {
  const [rows, setRows] = useState([]),
    [count, setCount] = useState(0),
    [page, setPage] = useState(0),
    [version, reload] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [editor, setEditor] = useState(undefined),
    [pending, setPending] = useState(false)
  const sections = kind === 'sections',
    pk = sections ? 'key' : 'id',
    size = 20
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    portfolio
      .list(kind, { page, size })
      .then(({ rows: data, count }) => {
        if (!active) return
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
  async function update(row, remove = false) {
    if (
      remove &&
      !window.confirm(
        'Delete “' +
          row.title +
          '”? This removes the entry from this browser’s portfolio.',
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
          ? 'Entry deleted.'
          : row.published
            ? 'Entry unpublished.'
            : 'Entry published.',
      )
    } catch (e) {
      setError(asError(e))
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="manager">
      <div className="line-between">
        <h2>{labels[kind]}</h2>
        {!sections && (kind !== 'profile' || !count) && (
          <button
            className="btn primary"
            disabled={loading || pending}
            onClick={() => setEditor(null)}
          >
            <Plus size={16} />
            Add entry
          </button>
        )}
      </div>
      {sections && (
        <p>
          Lower display orders appear first. Edit Selected work or Achievements
          to set how many entries appear before Show all.
        </p>
      )}
      {['projects', 'publications'].includes(kind) && (
        <p>
          Featured projects and publications appear first in Selected work.
          Display order ranks them across both collections.
        </p>
      )}
      {kind === 'certifications' && (
        <p>All published certifications appear on the homepage.</p>
      )}
      {kind === 'achievements' && (
        <p>
          Display order determines which achievements appear first. Set the
          homepage limit in Section order.
        </p>
      )}
      <div className="line-between meta-line">
        <span>
          {loading
            ? 'Loading entries…'
            : count + ' ' + (count === 1 ? 'entry' : 'entries')}
        </span>
        <button
          className="text-link"
          disabled={pending || loading}
          onClick={() => refresh()}
        >
          Refresh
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
      {!loading && !error && !rows.length && <p>No entries yet.</p>}
      {rows.map((row) => (
        <article className="admin-row" key={row[pk]}>
          <div>
            <div className="micro">
              {row.published ? 'Published' : 'Draft'} · Order {row.sort_order}
              {sections &&
                ['work', 'achievements'].includes(row.key) &&
                ' · Homepage limit ' + (row.home_limit ?? 3)}
              {row.featured &&
                ['projects', 'publications'].includes(kind) &&
                ' · Featured'}
            </div>
            <h3>{row.title}</h3>
          </div>
          <div className="row-tools">
            <button
              className="icon-btn"
              aria-label={'Edit ' + row.title}
              disabled={pending || loading}
              onClick={() => setEditor(row)}
            >
              <FilePenLine size={16} />
            </button>
            <button
              className="icon-btn"
              aria-label={
                (row.published ? 'Unpublish ' : 'Publish ') + row.title
              }
              disabled={pending || loading}
              onClick={() => update(row)}
            >
              {row.published ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            {!sections && (
              <button
                className="icon-btn"
                aria-label={'Delete ' + row.title}
                disabled={pending || loading}
                onClick={() => update(row, true)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </article>
      ))}
      {count > size && (
        <div className="form-actions">
          <button disabled={!page || loading} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button
            disabled={(page + 1) * size >= count || loading}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
      {editor !== undefined && (
        <Editor
          kind={kind}
          row={editor}
          onClose={() => setEditor(undefined)}
          onSave={refresh}
        />
      )}
    </section>
  )
}
export default function Admin({ theme }) {
  const [kind, setKind] = useState('experiences')
  useEffect(() => {
    document.title = 'Portfolio studio · Local preview'
  }, [])
  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href={base}>
            Portfolio studio
          </a>
          <div className="nav-tools">
            <a href={base} className="text-link">
              <ArrowLeft size={15} />
              Portfolio
            </a>
            {theme}
          </div>
        </div>
      </header>
      <main className="wrap admin-main">
        <div className="studio-heading">
          <span className="eyebrow">
            <i />
            Browser-local preview
          </span>
          <h1>Portfolio studio</h1>
          <p>
            Try managing content here. Changes and uploads stay in this browser.
            Publishing updates your local portfolio view.
          </p>
        </div>
        <div className="studio">
          <nav aria-label="Content collections">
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
          <Manager key={kind} kind={kind} />
        </div>
      </main>
    </>
  )
}
