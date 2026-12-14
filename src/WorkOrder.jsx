import React, { useRef, useState, useEffect } from 'react'
import { GripVertical, ArrowUp, ArrowDown } from 'lucide-react'
import { portfolio } from './data/service'

export default function WorkOrder({ close }) {
  const dialog = useRef(null),
    list = useRef(null)
  const [initial, setInitial] = useState([]),
    [rows, setRows] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true)
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    let active = true
    portfolio
      .workOrder()
      .then((items) => {
        if (active) {
          setInitial(items)
          setRows(items)
        }
      })
      .catch(() => {
        if (active) setError('Daftar karya belum dapat dimuat.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      el.close()
    }
  }, [])
  function move(from, to) {
    if (from === to || to < 0 || to >= rows.length) return
    const next = rows.slice()
    next.splice(to, 0, ...next.splice(from, 1))
    setRows(next)
    requestAnimationFrame(() =>
      list.current?.children[to]?.scrollIntoView({ block: 'nearest' }),
    )
  }
  async function save() {
    setBusy(true)
    try {
      await portfolio.saveWorkOrder(
        initial,
        rows.map((row) => row.id),
      )
      close(true)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  const changed = rows.some((r, i) => initial[i].id !== r.id)
  return (
    <dialog
      ref={dialog}
      className="editor order-dialog"
      aria-labelledby="order-heading"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close(false)
      }}
    >
      <h2 id="order-heading">Urutan karya</h2>
      <p>
        Seret gagang di kiri atau gunakan panah. Posisi unggulan tetap di atas.
        Karya yang masuk atau keluar dari posisi itu ikut berubah status
        unggulannya.
      </p>
      {loading && <p>Memuat karya…</p>}
      <ol ref={list}>
        {rows.map((r, i) => (
          <li key={r.id}>
            <OrderGrip title={r.title} i={i} busy={busy} move={move} />
            <div>
              <small>
                {i + 1} · {r.kind === 'projects' ? 'Proyek' : 'Publikasi'}
                {!r.published ? ' · Draf' : ''}
                {initial[i].featured ? ' · Unggulan' : ''}
              </small>
              <strong title={r.title}>{r.title}</strong>
            </div>
            <button
              disabled={busy || !i}
              aria-label={'Naikkan ' + r.title}
              onClick={() => move(i, i - 1)}
            >
              <ArrowUp size={16} />
            </button>
            <button
              disabled={busy || i === rows.length - 1}
              aria-label={'Turunkan ' + r.title}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown size={16} />
            </button>
          </li>
        ))}
      </ol>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button
          className="btn secondary"
          disabled={busy}
          onClick={() => close(false)}
        >
          Batal
        </button>
        <button
          className="btn primary"
          disabled={busy || !changed}
          onClick={save}
        >
          {busy ? 'Menyimpan…' : 'Simpan urutan'}
        </button>
      </div>
    </dialog>
  )
}

export function OrderGrip({ title, i, busy, move, inline = false }) {
  const drag = useRef(null)
  useEffect(
    () => () => {
      drag.current = null
    },
    [],
  )
  function start(e) {
    if (e.button !== 0 || busy || drag.current) return
    const handle = e.currentTarget
    const row = handle.parentElement
    const list = row.parentElement
    if (list.querySelector('.moving')) return
    const items = Array.from(list.children)
    const boxes = items.map((item) => item.getBoundingClientRect())
    const scroll = inline ? document.scrollingElement : list
    const d = {
      id: e.pointerId,
      start: e.clientY,
      y: e.clientY,
      to: i,
      top: scroll.scrollTop,
      items,
    }
    drag.current = d
    row.classList.add('moving')
    handle.setPointerCapture(e.pointerId)
    function paint() {
      const delta = d.y - d.start + scroll.scrollTop - d.top
      const origin = boxes[i]
      const edge = (delta < 0 ? origin.top : origin.bottom) + delta
      d.to = boxes.filter(
        (b, j) => j !== i && edge > b.top + b.height / 2,
      ).length
      items.forEach((item, j) => {
        const shift =
          j === i
            ? Math.max(
                boxes[0].top - origin.top,
                Math.min(delta, boxes.at(-1).bottom - origin.bottom),
              )
            : j > i && j <= d.to
              ? -origin.height
              : j < i && j >= d.to
                ? origin.height
                : 0
        item.style.transform = 'translateY(' + shift + 'px)'
      })
    }
    d.paint = paint
    function tick() {
      if (drag.current !== d) return
      const box = inline
        ? { top: 72, bottom: window.innerHeight }
        : list.getBoundingClientRect()
      if (Math.abs(d.y - d.start) > 5) {
        if (d.y < box.top + 28) scroll.scrollTop -= 8
        if (d.y > box.bottom - 28) scroll.scrollTop += 8
      }
      paint()
      requestAnimationFrame(tick)
    }
    tick()
  }
  function finish(e, save) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    if (save) {
      d.y = e.clientY
      d.paint()
    }
    drag.current = null
    for (const item of d.items) {
      item.style.transform = ''
      item.classList.remove('moving')
    }
    if (save) move(i, d.to)
  }
  return (
    <button
      className="order-grip"
      title="Seret atau gunakan tombol panah atas dan bawah"
      aria-label={'Geser ' + title}
      disabled={busy}
      onPointerDown={(e) => start(e)}
      onPointerMove={(e) => {
        if (drag.current?.id === e.pointerId) drag.current.y = e.clientY
      }}
      onPointerUp={(e) => finish(e, true)}
      onPointerCancel={(e) => finish(e, false)}
      onLostPointerCapture={(e) => finish(e, false)}
      onKeyDown={(e) => {
        if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault()
          move(i, i + (e.key === 'ArrowUp' ? -1 : 1))
        }
      }}
    >
      <GripVertical size={20} />
    </button>
  )
}
