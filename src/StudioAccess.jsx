import React, { useState, useEffect } from 'react'
import { client } from './data/service'
import { base } from './settings'

export default function StudioAccess({ children }) {
  const [session, setSession] = useState(undefined)
  const [editor, setEditor] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    let current, userId
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, next) => {
      if (next?.access_token && next.access_token === current) return
      if (next?.user.id !== userId) {
        setEditor(false)
        setError('')
        userId = next?.user.id
      }
      current = next?.access_token
      setSession(next)
      if (!next) {
        setEditor(false)
        return
      }
      const token = current
      setTimeout(async () => {
        if (!active || current !== token) return
        const { data, error } = await client.rpc('portfolio_is_editor')
        if (!active || current !== token) return
        setEditor(data === true)
        setError(
          error?.message ||
            (data ? '' : 'Akun ini tidak memiliki akses Studio.'),
        )
      }, 0)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])
  async function login() {
    setBusy(true)
    try {
      const settings = await fetch(
        import.meta.env.VITE_SUPABASE_URL + '/auth/v1/settings',
        { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY } },
      )
      if (!settings.ok) throw new Error('Pengaturan login tidak dapat dimuat.')
      if (!(await settings.json()).external.github)
        throw new Error(
          'Login GitHub belum aktif di Supabase Auth. Aktifkan GitHub di Authentication → Providers.',
        )
      const { error } = await client.auth.signInWithOAuth({
        provider: 'github',
        options: { redirectTo: location.origin + base + 'admin/' },
      })
      if (error) throw error
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  if (editor && session) return children
  return (
    <main className="wrap admin-main">
      <div className="studio-heading">
        <a className="text-link" href={base}>
          ← Portofolio
        </a>
        <h1>Studio portofolio</h1>
        {error && <p role="alert">{error}</p>}
        {session === undefined || (session && !error) ? (
          <p>Memeriksa akses…</p>
        ) : session ? (
          <button className="btn primary" onClick={signOut}>
            Keluar
          </button>
        ) : (
          <button className="btn primary" disabled={busy} onClick={login}>
            Masuk dengan GitHub
          </button>
        )}
      </div>
    </main>
  )
}

export async function signOut() {
  const { error } = await client.auth.signOut({ scope: 'local' })
  if (error) window.alert(error.message)
}
