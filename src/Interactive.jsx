import { base } from './settings'
import React, { useState, useRef, useLayoutEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Database,
  ChartLine,
  ShieldCheck,
  Sigma,
  BriefcaseBusiness,
  ChartPie,
  BrainCircuit,
  ChartScatter,
  Activity,
  ChartNoAxesCombined,
  Network,
  MapPinned,
  Waypoints,
  ChartColumn,
  HeartPulse,
  Presentation,
  Earth,
  Umbrella,
  Landmark,
  Scale,
  FileChartColumn,
  TrendingUp,
  ChartSpline,
  Binary,
  ScrollText,
  Coins,
} from 'lucide-react'

export function Timeline({ rows, render, t }) {
  const track = useRef(null),
    drag = useRef(null)
  const [position, setPosition] = useState({ start: false, end: true })
  const ordered = [...rows].sort(
    (a, b) =>
      (a.start_month || '').localeCompare(b.start_month || '') ||
      a.sort_order - b.sort_order,
  )
  const signature = ordered.map((r) => r.id).join(',')
  const measure = () => {
    const el = track.current
    if (el)
      setPosition({
        start: el.scrollLeft < 2,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
      })
  }
  useLayoutEffect(() => {
    const el = track.current
    el.scrollLeft = el.scrollWidth
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [signature])
  function slide(direction) {
    const el = track.current
    el.scrollBy({
      left: direction * (el.children[0].getBoundingClientRect().width + 20),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <>
      <div className="rail-controls">
        <button
          aria-label={t('Previous experience')}
          disabled={position.start}
          onClick={() => slide(-1)}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label={t('Next experience')}
          disabled={position.end}
          onClick={() => slide(1)}
        >
          <ArrowRight />
        </button>
      </div>
      <div
        className="career-rail"
        tabIndex={0}
        aria-label={t('Experience timeline')}
        ref={track}
        onPointerDown={(e) => {
          if (
            e.pointerType !== 'mouse' ||
            e.button !== 0 ||
            e.target.closest('button,a')
          )
            return
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft }
        }}
        onPointerMove={(e) => {
          if (!drag.current || !e.buttons) return
          const delta = e.clientX - drag.current.x
          if (Math.abs(delta) > 4) {
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.scrollLeft = drag.current.left - delta
            e.preventDefault()
          }
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onScroll={measure}
      >
        {ordered.map((row) => (
          <article key={row.id}>
            <time>{row.period}</time>
            <div className="career-card">
              <div className="institution">
                <span className="micro">{row.category}</span>
                {row.institution_logo && (
                  <img
                    loading="lazy"
                    alt={row.subtitle}
                    src={base + 'icons/' + row.institution_logo}
                  />
                )}
              </div>
              <h3>{row.title}</h3>
              <strong>{row.subtitle}</strong>
              {render(row)}
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
const marks = {
  R: 'r.svg',
  Python: 'python.svg',
  AppSheet: 'appsheet.svg',
  'Google Sheets': 'sheets.svg',
  Excel: 'microsoftexcel.svg',
  Word: 'microsoftword.svg',
  PowerPoint: 'microsoftpowerpoint.svg',
  'Looker Studio': 'looker.svg',
  RStudio: 'rstudio.svg',
  MySQL: 'mysql.svg',
  Canva: 'canva.svg',
  'Adobe Photoshop': 'photoshop.svg',
}
const symbols = {
  SQL: Database,
  Reserving: ShieldCheck,
  'Premium calculation': Sigma,
  'Asset–liability management': BriefcaseBusiness,
  'Portfolio management': ChartPie,
  'Machine learning': BrainCircuit,
  'Statistical modeling': ChartScatter,
  'Time series': ChartLine,
  'Survival analysis': Activity,
  'Generalized linear models': Network,
  'Spatial analysis': MapPinned,
  'Path analysis': Waypoints,
  'Cluster analysis': ChartColumn,
  'Healthcare analytics': HeartPulse,
  'Data visualization': Presentation,
  'Regression analysis': TrendingUp,
  'Data mining': Binary,
  'Exploratory data analysis': ChartNoAxesCombined,
  'Google Earth Engine': Earth,
  Reinsurance: Umbrella,
  'Pension funds': Landmark,
  Valuation: Scale,
  'Financial modeling': ChartSpline,
  'Financial reporting': FileChartColumn,
  'Insurance claims': ScrollText,
  'Interest rate derivatives': Coins,
}
export function SkillStrip({ rows, t }) {
  const translated = new Map(
    Object.entries(symbols).flatMap(([key, icon]) => [
      [key, icon],
      [t(key), icon],
    ]),
  )
  const tools = rows.flatMap((row) =>
    row.tags.map((name) => ({ name, Icon: translated.get(name) })),
  )
  if (!tools.length) return null
  return (
    <div className="skill-strip">
      <div className="skill-window" tabIndex={0}>
        <div className="skill-track">
          {[0, 1].map((copy) => (
            <div
              className="skill-run"
              key={copy}
              aria-hidden={copy ? true : undefined}
            >
              {Array.from(
                { length: Math.max(1, Math.ceil(12 / tools.length)) },
                () => tools,
              )
                .flat()
                .map(({ name, Icon }, i) => (
                  <span key={i} aria-hidden={i >= tools.length || undefined}>
                    {Object.hasOwn(marks, name) ? (
                      <img
                        src={base + 'icons/' + marks[name]}
                        loading="lazy"
                        width="22"
                        height="22"
                        alt=""
                      />
                    ) : (
                      Icon && <Icon size={19} />
                    )}
                    {name}
                  </span>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
