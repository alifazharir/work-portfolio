import React, { useState, useRef, useEffect } from 'react'
import { Download, FileText, X } from 'lucide-react'
import { useLanguage } from '../Language'
import { base } from '../settings'
import { cvContent, filename } from './content.mjs'
import './download.css'

export function saveFile(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

// GitHub Pages serves prebuilt PDFs. Local Studio edits use the same layout on demand.
async function staticPdf(data, file) {
  if (
    import.meta.env.VITE_SUPABASE_URL ||
    !import.meta.env.PROD ||
    !globalThis.crypto?.subtle
  )
    return
  try {
    const response = await fetch(base + 'cv/index.json')
    if (!response.ok) return
    const index = await response.json()
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify(data)),
    )
    const hex = Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    if (index[file] !== hex) return
    const pdf = await fetch(base + 'cv/' + file)
    if (pdf.ok && pdf.headers.get('Content-Type')?.includes('application/pdf'))
      return await pdf.blob()
  } catch {
    // A missing static file can still be produced from the current snapshot.
  }
}

export function usePdf(entries, lang) {
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  async function download(version) {
    const file = filename(version, lang)
    setBusy(version.id)
    setError('')
    try {
      const data = cvContent(version, entries, lang)
      let blob = await staticPdf(data, file)
      if (!blob) {
        const { renderPdf } = await import('./pdf.mjs')
        const bytes = await renderPdf(data, version.name)
        blob = new Blob([bytes], { type: 'application/pdf' })
      }
      saveFile(blob, file)
    } catch {
      setError(
        lang === 'en'
          ? 'Could not create this PDF. Please try again.'
          : 'PDF gagal dibuat. Silakan coba lagi.',
      )
    } finally {
      setBusy(null)
    }
  }
  return { download, busy, error }
}

export function CVDownload({ versions, entries }) {
  const ref = useRef(null)
  const { lang } = useLanguage()
  const en = lang === 'en'
  const { download, busy, error } = usePdf(entries, lang)
  const label = en ? 'Download CV' : 'Unduh CV'
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (open) ref.current.showModal()
  }, [open])
  return (
    <>
      <button
        className="btn secondary cv-open"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Download size={16} />
        {label}
      </button>
      {open && (
        <dialog
          className="cv-download"
          aria-labelledby="cv-heading"
          ref={ref}
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === ref.current) ref.current.close()
          }}
        >
          <div>
            <div className="line-between">
              <h2 id="cv-heading">{label}</h2>
              <button
                className="icon-btn"
                aria-label={en ? 'Close' : 'Tutup'}
                onClick={() => ref.current.close()}
              >
                <X size={18} />
              </button>
            </div>
            {versions.map((v) => (
              <button
                key={v.id}
                disabled={busy !== null}
                className="cv-file"
                onClick={() => download(v)}
              >
                <FileText size={21} />
                <span>
                  <strong>{v.name}</strong>
                  <small>
                    {busy === v.id
                      ? en
                        ? 'Preparing PDF…'
                        : 'Menyiapkan PDF…'
                      : 'PDF · ' + (en ? 'English' : 'Bahasa Indonesia')}
                  </small>
                </span>
                <Download size={17} />
              </button>
            ))}
            {error && <p role="alert">{error}</p>}
          </div>
        </dialog>
      )}
    </>
  )
}
