import React, { useEffect, useState } from 'react'
import { Languages } from 'lucide-react'

const pair = { sourceLanguage: 'id', targetLanguage: 'en' }

export function EnglishFields({
  inputs,
  labelFor,
  change,
  busy,
  translating,
  setTranslating,
}) {
  const [available, setAvailable] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    if (window.Translator?.availability) {
      window.Translator.availability(pair)
        .then((state) => {
          if (active) setAvailable(state !== 'unavailable')
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [])
  async function translate(input) {
    setError('')
    setTranslating(input.id)
    let translator
    try {
      translator = await window.Translator.create(pair)
      const suggestion = await translator.translate(input.source)
      change(input.id, suggestion)
    } catch {
      setError(
        'Terjemahan di peramban belum tersedia. Kamu bisa mengisi teks Inggris secara manual.',
      )
    } finally {
      translator?.destroy()
      setTranslating('')
    }
  }
  return (
    <div className="english-fields">
      <p>
        Periksa padanan Inggris di bawah ini. Kosongkan kolom untuk memakai teks
        utama di kedua bahasa.
      </p>
      {!inputs.length && <p>Isi teks utama terlebih dahulu.</p>}
      {inputs.map((input) => {
        const { id, key, index, source, value } = input
        const label =
          labelFor(key) + (index === undefined ? '' : ' ' + (index + 1))
        const Field =
          key === 'summary' || key === 'details' || source.length > 62
            ? 'textarea'
            : 'input'
        return (
          <div key={id} className="translation-field">
            <div className="line-between">
              <strong>{label}</strong>
              {available && !value && (
                <button
                  type="button"
                  className="text-link"
                  disabled={busy || !!translating}
                  onClick={() => translate(input)}
                >
                  <Languages size={15} />
                  {translating === id ? 'Menerjemahkan…' : 'Terjemahkan'}
                </button>
              )}
            </div>
            <p>{source}</p>
            <Field
              lang="en"
              aria-label={label + ' dalam bahasa Inggris'}
              value={value}
              disabled={busy || !!translating}
              maxLength={key === 'title' ? 400 : undefined}
              rows={Field === 'textarea' ? 3 : undefined}
              placeholder="Gunakan teks utama"
              onChange={(event) => change(id, event.target.value)}
            />
          </div>
        )
      })}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
    </div>
  )
}
