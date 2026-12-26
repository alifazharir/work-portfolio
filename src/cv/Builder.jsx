import React, { useEffect, useState } from 'react'
import {
  Download,
  Plus,
  Trash2,
  Check,
  FileText,
  ChevronDown,
} from 'lucide-react'
import { portfolio } from '../data/service'
import { sections, startingItems } from './content.mjs'
import { usePdf, saveFile } from './Download'
import './builder.css'

const types = [
  'Actuarial Pricing',
  'Data Analyst',
  'Actuarial Valuation',
  'Risk Management',
  'Research',
  'Business Analyst',
  'Data Science',
  'General',
]

export default function CVBuilder() {
  const [snapshot, setSnapshot] = useState(null)
  const [draft, setDraft] = useState(null)
  const [selected, select] = useState(null)
  const [lang, setLang] = useState('id')
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const {
    busy,
    error: pdfError,
    download,
  } = usePdf(snapshot?.entries || [], lang)
  useEffect(() => {
    let active = true
    let request = 0
    async function load() {
      const id = ++request
      try {
        const data = await portfolio.snapshot()
        if (active && id === request) setSnapshot(data)
      } catch {
        if (active)
          setError(
            'Data portofolio gagal dimuat. Muat ulang untuk mencoba lagi.',
          )
      }
    }
    load()
    const stop = portfolio.subscribe(load)
    return () => {
      active = false
      stop()
    }
  }, [])
  useEffect(() => {
    if (!draft) return
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [draft])
  if (!snapshot) return <p role="status">{error || 'Memuat konten…'}</p>
  const { entries } = snapshot
  const versions = draft?.versions ?? snapshot.versions
  const version = versions.find((v) => v.id === selected) || versions[0]
  const unused = types.filter((name) => !versions.some((v) => v.name === name))
  const hasProfile = entries.some((r) => r.collection === 'profile')
  const field = lang === 'id' ? 'description' : 'description_en'
  function change(next) {
    setDraft({
      versions: next,
      revision: draft ? draft.revision : snapshot.cvRevision,
    })
    setNotice('')
    setError('')
  }
  function update(props) {
    change(versions.map((v) => (v === version ? { ...v, ...props } : v)))
  }
  function add(name) {
    if (!unused.includes(name)) return
    const id = name.toLowerCase().replaceAll(' ', '-')
    change([
      ...versions,
      {
        id,
        name,
        description: '',
        description_en: '',
        items: startingItems(entries),
      },
    ])
    select(id)
    setAdding(false)
  }
  function remove() {
    if (!confirm('Hapus versi ' + version.name + ' dari daftar CV?')) return
    change(versions.filter((v) => v !== version))
    select(null)
  }
  function toggle(kind, id, enabled) {
    const items = version.items[kind] || []
    const ids = enabled ? [...items, id] : items.filter((value) => value !== id)
    update({ items: { ...version.items, [kind]: ids } })
  }
  async function save() {
    setSaving(true)
    try {
      const revision = await portfolio.saveVersions(versions, draft.revision)
      setSnapshot((old) => ({ ...old, versions, cvRevision: revision }))
      setDraft(null)
      setNotice(
        portfolio.remote
          ? 'Versi CV tersimpan di Supabase.'
          : 'Tersimpan. Daftar Unduh CV di peramban ini sudah diperbarui.',
      )
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <section className="manager cv-builder">
      <div className="line-between">
        <h2>CV Builder</h2>
        {unused.length > 0 && (
          <button
            className="btn secondary"
            disabled={saving}
            onClick={() => setAdding(!adding)}
            aria-expanded={adding}
          >
            <Plus size={16} />
            Tambah versi
          </button>
        )}
      </div>
      <p>
        Setiap versi yang disimpan tampil di menu Unduh CV. Pilih entri terbit
        untuk masing-masing versi.
      </p>
      {adding && (
        <div className="cv-new">
          <label>
            Jenis CV
            <select autoFocus value="" onChange={(e) => add(e.target.value)}>
              <option disabled value="">
                Pilih jenis CV
              </option>
              {unused.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <button className="text-link" onClick={() => setAdding(false)}>
            Tutup
          </button>
        </div>
      )}
      <div className="cv-toolbar">
        {version && (
          <label className="cv-select">
            <FileText size={17} />
            <select
              aria-label="Versi CV"
              disabled={saving}
              value={version.id}
              onChange={(e) => {
                select(e.target.value)
                setNotice('')
              }}
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {draft && (
          <button
            className="text-link"
            disabled={saving}
            onClick={() => {
              setDraft(null)
              setError('')
              setAdding(false)
            }}
          >
            Batal
          </button>
        )}
        <button
          className="btn primary"
          disabled={!draft || saving}
          onClick={save}
        >
          <Check size={15} />
          {saving ? 'Menyimpan…' : 'Simpan versi'}
        </button>
      </div>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {!hasProfile && (
        <p className="notice">Terbitkan profil agar CV dapat diunduh.</p>
      )}
      {!version ? (
        <p>Belum ada versi CV.</p>
      ) : (
        <fieldset disabled={saving} key={version.id}>
          <div className="line-between">
            <div className="filters" aria-label="Bahasa PDF" role="group">
              {['id', 'en'].map((l) => (
                <button
                  key={l}
                  aria-pressed={lang === l}
                  onClick={() => setLang(l)}
                >
                  {l === 'id' ? 'Indonesia' : 'English'}
                </button>
              ))}
            </div>
            <button
              className="text-link"
              disabled={busy !== null || !hasProfile}
              onClick={() => download(version)}
            >
              <Download size={16} />
              {busy ? 'Menyiapkan…' : 'Unduh PDF'}
            </button>
          </div>
          {pdfError && <p role="alert">{pdfError}</p>}
          <label className="cv-description">
            Deskripsi CV ({lang.toUpperCase()})
            <textarea
              rows={4}
              maxLength={1200}
              lang={lang}
              placeholder={
                lang === 'en'
                  ? 'Gunakan deskripsi utama atau ringkasan profil'
                  : 'Gunakan ringkasan profil'
              }
              value={version[field]}
              onChange={(e) => update({ [field]: e.target.value })}
            />
          </label>
          {Object.entries(sections).map(([kind, [label]]) => {
            const rows = entries.filter((row) => row.collection === kind)
            if (!rows.length) return null
            const ids = version.items[kind] || []
            return (
              <details
                className="cv-group"
                key={kind}
                open={kind === 'experiences'}
              >
                <summary>
                  {label}
                  <small>
                    {rows.filter((r) => ids.includes(r.id)).length} dari{' '}
                    {rows.length}
                  </small>
                  <ChevronDown size={16} />
                </summary>
                {rows.map((row) => (
                  <label key={row.id}>
                    <span>
                      {row.title}
                      {row.subtitle && <small>{row.subtitle}</small>}
                    </span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={ids.includes(row.id)}
                      onChange={(e) => toggle(kind, row.id, e.target.checked)}
                    />
                  </label>
                ))}
              </details>
            )
          })}
          <button className="text-link cv-delete" onClick={remove}>
            <Trash2 size={15} />
            Hapus versi {version.name}
          </button>
        </fieldset>
      )}
      <div className="cv-export">
        {!portfolio.remote && (
          <p>
            Untuk memperbarui GitHub Pages, simpan konfigurasi ke{' '}
            <code>src/data/cv.json</code> dan deploy bersama data portofolio
            yang dirujuk.
          </p>
        )}
        <button
          className="text-link"
          disabled={!!draft}
          onClick={() =>
            saveFile(
              new Blob([JSON.stringify(versions, null, 2) + '\n'], {
                type: 'application/json',
              }),
              'cv.json',
            )
          }
        >
          Ekspor konfigurasi CV <Download size={14} />
        </button>
      </div>
    </section>
  )
}
