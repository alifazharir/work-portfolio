import { useLanguage } from './Language'
import React, { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { portfolio } from './data/service'
async function blobFor(path) {
  return URL.createObjectURL(await portfolio.asset(path))
}
export function MediaImage({ path, alt = '', eager = false }) {
  const frame = useRef(null)
  const source = portfolio.publicImage(path)
  const [url, setUrl] = useState('')
  useEffect(() => {
    let active = true,
      held = ''
    setUrl('')
    if (source) return
    function load() {
      blobFor(path)
        .then((value) => {
          if (!active) return URL.revokeObjectURL(value)
          held = value
          setUrl(value)
        })
        .catch(() => {})
    }
    let observer
    if (eager || !('IntersectionObserver' in window)) load()
    else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return
          observer.disconnect()
          load()
        },
        { rootMargin: '120px' },
      )
      observer.observe(frame.current)
    }
    return () => {
      active = false
      observer?.disconnect()
      if (held) URL.revokeObjectURL(held)
    }
  }, [path, source, eager])
  return (
    <div className="media-image" ref={frame}>
      {(source || url) && (
        <img
          src={source || url}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
        />
      )}
    </div>
  )
}
export function Attachment({ path, title }) {
  const { t } = useLanguage()
  const [status, setStatus] = useState('')
  async function download() {
    setStatus('Downloading…')
    try {
      const url = await blobFor(path),
        anchor = document.createElement('a')
      anchor.href = url
      anchor.download =
        title.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 90) + '.pdf'
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setStatus('')
    } catch {
      setStatus('Download failed. Please try again.')
    }
  }
  return (
    <div>
      <button
        className="text-link"
        disabled={status === 'Downloading…'}
        onClick={download}
      >
        <Download size={15} /> {t('Supporting document')}
      </button>
      <small role="status">{status}</small>
    </div>
  )
}
