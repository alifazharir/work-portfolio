import React, { Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Sun, Moon } from 'lucide-react'
import { base, pages } from './settings'
import './style.css'
import './redesign.css'
import './details.css'
const Public = lazy(() => import('./Public'))
const Admin = lazy(() => import('./Admin'))

function App() {
  const [dark, setDark] = useState(() => {
    try {
      const choice = localStorage.getItem('portfolio-theme')
      if (choice) return choice === 'dark'
    } catch {}
    return matchMedia('(prefers-color-scheme: dark)').matches
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light')
    } catch {}
  }, [dark])
  const admin = location.pathname.slice(base.length).startsWith('admin')
  const theme = (
    <button
      className="icon-btn"
      aria-label={
        admin
          ? dark
            ? 'Gunakan mode terang'
            : 'Gunakan mode gelap'
          : dark
            ? 'Use light mode'
            : 'Use dark mode'
      }
      onClick={() => setDark(!dark)}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
  const route = location.pathname
    .slice(base.length)
    .replace(/index\.html$/, '')
    .replace(/^\/+|\/+$/g, '')
  return (
    <Suspense
      fallback={
        <div className="screen-message" role="status">
          {admin ? 'Membuka studio…' : 'Opening portfolio…'}
        </div>
      }
    >
      {route === 'admin' || route === 'admin/index.html' ? (
        <Admin theme={theme} />
      ) : !route || pages.includes(route) ? (
        <Public theme={theme} page={route} />
      ) : (
        <main className="screen-message">
          <h1>Page not found</h1>
          <a href={base}>Return to portfolio</a>
        </main>
      )}
    </Suspense>
  )
}
// Keep old /contact/ bookmarks pointing at the single footer destination.
if (
  location.pathname.slice(base.length).match(/^contact(?:\/(?:index\.html)?)?$/)
)
  history.replaceState(null, '', base + '#contact')
createRoot(document.getElementById('root')).render(<App />)
