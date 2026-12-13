import React, { useEffect, useRef } from 'react'
import { ScanLine } from 'lucide-react'

function useFigure(draw, deps) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d')
    if (!ctx) return
    const paint = () => {
      const { width: w, height: h } = canvas.getBoundingClientRect()
      if (!w || !h) return
      const scale = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw(ctx, w, h)
    }
    const observer = new ResizeObserver(paint)
    observer.observe(canvas)
    paint()
    return () => observer.disconnect()
  }, deps)
  return ref
}

const palettes = {
  survival: ['#e4f0fa', '#285d8a', '#8facc4'],
  finance: ['#e1e7dc', '#416850', '#90aa8e'],
  forecast: ['#e6edf2', '#396178', '#94b8ca'],
  spatial: ['#e2f1f0', '#226764', '#7caeac'],
  pension: ['#e1ebf6', '#2a5177', '#8caccd'],
  pulse: ['#e4f1f8', '#116480', '#91bbd2'],
  efficiency: ['#e6edf7', '#325c86', '#95b4d0'],
  regression: ['#e4f0ed', '#2e6566', '#83b1ac'],
  gdp: ['#e2eef5', '#245472', '#79a5c1'],
  grid: ['#dfe5eb', '#496982', '#9ab2c7'],
}
export function WorkArt({ type = 'grid' }) {
  const [bg, ink, soft] = palettes[type] || palettes.grid
  const ref = useFigure(
    (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let x = 12; x < w; x += 13)
        for (let y = 10; y < h; y += 13) {
          c.fillStyle = soft + '99'
          c.fillRect(x, y, 1, 1)
        }
      const l = w * 0.13,
        r = w * 0.9,
        t = h * 0.22,
        b = h * 0.83
      c.strokeStyle = soft + '85'
      c.lineWidth = 1
      for (let i = 0; i < 4; i++) {
        const y = t + ((b - t) * i) / 3
        c.beginPath()
        c.moveTo(l, y)
        c.lineTo(r, y)
        c.stroke()
      }
      function path(points, color, width = 2, dash = []) {
        c.beginPath()
        c.setLineDash(dash)
        c.strokeStyle = color
        c.lineWidth = width
        points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
        c.stroke()
        c.setLineDash([])
      }
      // Schematic illustrations, never a plot of patient or employer data.
      const point = (x, y) => [l + x * (r - l), b - y * (b - t)]
      const curve = (fn, count = 64) =>
        Array.from({ length: count + 1 }, (_, i) =>
          point(i / count, fn(i / count)),
        )
      const dot = (x, y, size, color) => {
        c.beginPath()
        c.arc(...point(x, y), size, 0, Math.PI * 2)
        c.fillStyle = color
        c.fill()
      }
      if (type === 'spatial') {
        for (let j = 0; j < 12; j++) {
          path(
            curve(
              (x) =>
                0.1 +
                0.07 * j +
                0.12 * Math.sin(x * 6 + j * 0.34) +
                0.065 * Math.sin(x * 15 + j * 0.27),
            ),
            j % 3 === 0 ? ink : soft,
            j % 3 === 0 ? 1.6 : 1,
          )
        }
        for (const [x, y] of [
          [0.16, 0.34],
          [0.42, 0.72],
          [0.58, 0.21],
          [0.79, 0.64],
        ]) {
          dot(x, y, 6, bg)
          dot(x, y, 4, ink)
        }
      } else if (type === 'pension') {
        for (let i = 0; i <= 20; i++) {
          const x = i / 20
          path([point(x, 0), point(x, 0.08 + 0.78 * x * x)], soft, 5)
        }
        path(
          curve((x) => 0.1 + 0.92 * Math.pow(x, 1.6)),
          ink,
          2.6,
        )
        for (const x of [0.25, 0.5, 0.75, 1])
          dot(x, 0.1 + 0.92 * Math.pow(x, 1.6), 3.5, ink)
      } else if (type === 'pulse') {
        for (const j of [0.24, 0.48, 0.72]) {
          const points = []
          for (let i = 0; i < 3; i++) {
            for (const [x, y] of [
              [0, 0],
              [0.17, 0],
              [0.25, 0.05],
              [0.33, 0],
              [0.41, 0],
              [0.46, -0.08],
              [0.52, 0.29],
              [0.58, -0.16],
              [0.64, 0],
              [0.72, 0],
              [0.82, 0.07],
              [0.93, 0],
              [1, 0],
            ]) {
              points.push(point((i + x) / 3, j + y))
            }
          }
          path(points, j === 0.48 ? ink : soft, j === 0.48 ? 2.6 : 1.35)
        }
      } else if (type === 'efficiency' || type === 'regression') {
        const rising = type === 'efficiency'
        const fn = (x) =>
          rising ? 0.12 + 0.86 * Math.sqrt(x) : 0.93 - 0.82 * x
        for (let i = 0; i < 58; i++) {
          const x = 0.04 + (0.92 * ((i * 37) % 59)) / 59
          const scatter = 0.12 * Math.sin(i * 5) + 0.11 * Math.cos(i * 13)
          dot(
            x,
            fn(x) + (rising ? -Math.abs(scatter) * 1.6 - 0.05 : scatter),
            2 + (i % 3) * 0.4,
            soft,
          )
        }
        path(curve(fn), ink, 2.4)
        if (rising)
          for (const x of [0.06, 0.21, 0.4, 0.68, 0.97]) dot(x, fn(x), 3.5, ink)
      } else if (type === 'gdp') {
        const series = (x) =>
          0.16 +
          0.68 * x +
          0.1 * Math.sin(27 * x) -
          0.39 * Math.exp(-(((x - 0.62) * 25) ** 2))
        path(curve(series, 55), ink, 2.25)
        path(
          curve((x) => 0.15 + 0.68 * x + 0.05 * Math.cos(20 * x)),
          soft,
          2,
          [4, 3],
        )
      } else if (type === 'survival') {
        for (let k = 0; k < 3; k++) {
          const points = [[l, t + k * 3]]
          for (let i = 1; i <= 13; i++) {
            const x = l + ((r - l) * i) / 13,
              prev = points.at(-1)[1]
            points.push(
              [x, prev],
              [
                x,
                t + (b - t) * (1 - Math.exp(-i * (0.051 + k * 0.06))) + k * 3,
              ],
            )
          }
          path(
            points,
            k === 0 ? ink : k === 1 ? '#6894af' : soft,
            k === 0 ? 2.5 : 1.7,
          )
        }
      } else if (type === 'finance') {
        const heights = [
          0.27, 0.43, 0.34, 0.56, 0.45, 0.65, 0.51, 0.71, 0.68, 0.83, 0.75,
          0.96,
        ]
        const gap = (r - l) / heights.length
        heights.forEach((v, i) => {
          c.fillStyle = i % 3 === 0 ? ink : soft
          c.fillRect(l + i * gap, b - v * (b - t), gap * 0.64, v * (b - t))
        })
        path(
          heights.map((v, i) => [
            l + (i + 0.3) * gap,
            b - (v * 0.8 + 0.15) * (b - t),
          ]),
          ink,
          1.5,
        )
      } else {
        const points = Array.from({ length: 70 }, (_, i) => [
          l + ((r - l) * i) / 69,
          b -
            (0.16 +
              i / 110 +
              0.095 * Math.sin(i * 0.43) +
              0.085 * Math.cos(i * 1.31)) *
              (b - t),
        ])
        path(points.slice(0, 47), ink, 2.2)
        const tail = points.slice(46),
          band = tail.map(([x, y], i) => [x, y - i * 0.55])
        c.beginPath()
        ;[
          ...band,
          ...tail
            .toReversed()
            .map(([x, y], i) => [x, y + (tail.length - 1 - i) * 0.56]),
        ].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
        c.closePath()
        c.fillStyle = soft + '8c'
        c.fill()
        path(tail, ink, 1.8, [4, 3])
      }
    },
    [type],
  )
  return (
    <div className="work-art" style={{ background: bg }}>
      <canvas ref={ref} aria-hidden="true" />
      <ScanLine size={14} aria-hidden="true" />
    </div>
  )
}
