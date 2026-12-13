import React, { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Images, Maximize2, X } from 'lucide-react'
import { useLanguage } from './Language'
import { MediaImage } from './Media'

function Viewer({ items, index, select }) {
  const ref = useRef(null)
  const { t } = useLanguage()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const item = items[index]
  const step = (delta) => select((index + delta + items.length) % items.length)
  const close = () => select(null)

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-labelledby="media-caption"
      onCancel={(event) => {
        event.stopPropagation()
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') step(-1)
        if (event.key === 'ArrowRight') step(1)
      }}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div className="viewer-panel">
        <div className="line-between">
          <strong id="media-caption" aria-live="polite">
            {item.caption}
          </strong>
          <button
            className="icon-btn"
            aria-label={t('Close image')}
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        <MediaImage key={item.path} alt={item.caption} path={item.path} eager />
        {items.length > 1 && (
          <div className="viewer-controls">
            <button
              className="icon-btn"
              aria-label={t('Previous image')}
              onClick={() => step(-1)}
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              {index + 1} / {items.length}
            </span>
            <button
              className="icon-btn"
              aria-label={t('Next image')}
              onClick={() => step(1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}

export default function Gallery({ row, compact = false }) {
  const { t } = useLanguage()
  const [selected, select] = useState(null)
  const items = [
    ...(row.image_path ? [{ path: row.image_path, caption: row.title }] : []),
    ...(row.gallery || []).map((item) => ({
      ...item,
      caption: t(item.caption) || row.title,
    })),
  ]
  if (!items.length) return null

  return (
    <>
      {compact ? (
        <button
          className="text-link"
          aria-haspopup="dialog"
          onClick={() => select(0)}
        >
          <Images size={16} /> {t('View photos')} ({items.length})
        </button>
      ) : (
        <div className="entry-gallery">
          {items.map((item, i) => (
            <button
              key={item.path}
              aria-haspopup="dialog"
              onClick={() => select(i)}
            >
              <MediaImage path={item.path} />
              <span>
                {item.caption}
                <Maximize2 size={13} />
              </span>
            </button>
          ))}
        </div>
      )}
      {items[selected] && (
        <Viewer items={items} index={selected} select={select} />
      )}
    </>
  )
}
