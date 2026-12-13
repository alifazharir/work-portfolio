import React, { createContext, useContext, useEffect, useState } from 'react'
import { base } from './settings'
const Context = createContext(null)
export function Language({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('portfolio-language') === 'en' ? 'en' : 'id'
    } catch {
      return 'id'
    }
  })
  const [catalog, setCatalog] = useState(null),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    if (lang === 'en' || catalog) return
    let active = true
    fetch(base + 'content/id.json')
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((d) => {
        if (active) setCatalog(d)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [lang, catalog])
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('portfolio-language', lang)
    } catch {}
  }, [lang])
  const t = (value) =>
    lang === 'id'
      ? catalog && Object.hasOwn(catalog, value)
        ? catalog[value]
        : value
      : value
  if (lang === 'id' && !catalog)
    return (
      <div className="screen-message" role="status">
        {failed ? (
          <button onClick={() => location.reload()}>
            Terjemahan belum termuat. Coba lagi
          </button>
        ) : (
          'Memuat portofolio…'
        )}
      </div>
    )
  return (
    <Context.Provider value={{ lang, setLang, t }}>{children}</Context.Provider>
  )
}
export function useLanguage() {
  return useContext(Context)
}
export function LanguageSwitch() {
  const { lang, setLang } = useLanguage()
  return (
    <div className="lang-switch" aria-label="Bahasa / Language">
      {['id', 'en'].map((v) => (
        <button
          key={v}
          aria-label={v === 'id' ? 'Bahasa Indonesia' : 'English'}
          aria-pressed={lang === v}
          onClick={() => setLang(v)}
        >
          {v.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
