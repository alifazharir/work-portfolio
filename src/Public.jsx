import { CVDownload } from './cv/Download'
import { Language, useLanguage, LanguageSwitch } from './Language'
import { Timeline, SkillStrip } from './Interactive'
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Globe,
  GraduationCap,
  Layers3,
  Menu,
  Mail,
  Plus,
  X,
} from 'lucide-react'
import { base, safeLink } from './settings'
import { portfolio } from './data/service'
import { WorkArt } from './Graphics'
import { Attachment, MediaImage } from './Media'
import Gallery from './Gallery'
import { displayRow } from './data/localization.mjs'
import { useScrollReveal } from './ScrollReveal'

function ResourceLinks({ row }) {
  const { t } = useLanguage()
  const urls = [
    [row.link_url, row.link_label || t('Open resource')],
    [row.repo_url, t('Repository')],
    [row.demo_url, t('Live demo')],
  ].filter(([u]) => safeLink(u))
  return (
    <div className="resources">
      {row.collection === 'experiences' && <Gallery row={row} compact />}
      {urls.map(([url, label]) => (
        <a
          key={label}
          className="text-link"
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          {label}
          <ArrowUpRight size={14} />
        </a>
      ))}
      {row.file_path && <Attachment path={row.file_path} title={row.title} />}
    </div>
  )
}
function Tags({ values }) {
  return (
    values?.length > 0 && (
      <div className="tags">
        {values.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </div>
    )
  )
}
function Details({ row }) {
  return (
    <>
      {row.summary && <p>{row.summary}</p>}
      {row.details.length > 0 && (
        <ul>
          {row.details.map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ul>
      )}
      <Tags values={row.tags} />
      {[
        'projects',
        'publications',
        'certifications',
        'achievements',
        'activities',
      ].includes(row.collection) && <Gallery row={row} />}
      <ResourceLinks row={row} />
    </>
  )
}
function EntryDialog({ row, close }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  useLayoutEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="work-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article className="dialog-content">
        <div className="line-between">
          <span className="eyebrow">{row.category || t('Portfolio')}</span>
          <button
            className="icon-btn"
            aria-label={t('Close details')}
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="work-title">{row.title}</h2>
        <div className="meta-line">
          {[row.subtitle, row.status, row.period, row.location]
            .filter(Boolean)
            .join(' · ')}
        </div>
        <Details row={row} />
      </article>
    </dialog>
  )
}

function PreviewList({ rows, section, standalone, children }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const limit = standalone ? rows.length : (section.home_limit ?? 3)
  const id = section.key + '-items'
  return (
    <>
      <div id={id}>{children(expanded ? rows : rows.slice(0, limit))}</div>
      {rows.length > limit && (
        <div className="preview-actions">
          <button
            className="btn secondary"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => {
              if (expanded)
                document
                  .getElementById(section.key)
                  ?.scrollIntoView({ behavior: 'instant' })
              setExpanded(!expanded)
            }}
          >
            {t(expanded ? 'Show less' : 'Show all')}
            {expanded ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
          </button>
        </div>
      )}
    </>
  )
}

function Work({ section, rows, standalone = false }) {
  const { t } = useLanguage()
  const [filter, setFilter] = useState('All'),
    [open, setOpen] = useState('')
  const selected = rows.find((r) => r.id === open)
  const types = [
    'All',
    ...['Research', 'Projects'].filter((type) =>
      rows.some(
        (r) =>
          (r.collection === 'publications' ? 'Research' : 'Projects') === type,
      ),
    ),
  ]
  const active = types.includes(filter) ? filter : 'All'
  const visible = rows
    .filter(
      (r) =>
        active === 'All' ||
        (active === 'Research'
          ? r.collection === 'publications'
          : r.collection === 'projects'),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  return (
    <section id={section.key} className="section">
      <div className="section-heading">
        <div>
          {!standalone && (
            <>
              <span className="eyebrow">
                <i /> {t('Research & projects')}
              </span>
              <h2>{section.title}</h2>
            </>
          )}
        </div>
        {types.length > 2 && (
          <div className="filters" aria-label="Filter work">
            {types.map((v) => (
              <button
                key={v}
                aria-pressed={active === v}
                onClick={() => setFilter(v)}
              >
                {t(v)}
              </button>
            ))}
          </div>
        )}
      </div>
      <PreviewList
        key={active}
        rows={visible}
        section={section}
        standalone={standalone}
      >
        {(items) => (
          <div className="work-cards">
            {items.map((row) => (
              <button
                className="work-card"
                key={row.id}
                onClick={() => setOpen(row.id)}
              >
                {row.image_path ? (
                  <MediaImage path={row.image_path} />
                ) : (
                  <WorkArt type={row.artwork} />
                )}
                <div className="card-body">
                  <span className="micro">
                    {row.category || row.collection}
                  </span>
                  <div className="card-title">
                    <h3>{row.short_title || row.title}</h3>
                    <ArrowUpRight size={20} />
                  </div>
                  <p>{row.summary}</p>
                  <Tags values={row.tags} />
                </div>
              </button>
            ))}
          </div>
        )}
      </PreviewList>
      {selected && <EntryDialog row={selected} close={() => setOpen('')} />}
    </section>
  )
}
function Activities({ rows }) {
  const [open, setOpen] = useState('')
  const selected = rows.find((row) => row.id === open)
  return (
    <div className="activities-grid">
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          className="activity-card"
          aria-haspopup="dialog"
          onClick={() => setOpen(row.id)}
        >
          <span className="activity-date">
            {row.period || row.category}
            <Plus size={17} />
          </span>
          <strong>{row.short_title || row.title}</strong>
          <span className="activity-institution">
            {row.institution_logo && (
              <img
                src={base + 'icons/' + row.institution_logo}
                width="24"
                height="24"
                alt=""
                loading="lazy"
              />
            )}
            {row.subtitle}
          </span>
        </button>
      ))}
      {selected && <EntryDialog row={selected} close={() => setOpen('')} />}
    </div>
  )
}
function RecordList({ rows }) {
  return (
    <div className="record-list">
      {rows.map((row) => (
        <details
          className={'record ' + (row.featured ? 'featured' : '')}
          key={row.id}
        >
          <summary>
            <div className="record-date">
              {['certifications', 'achievements'].includes(row.collection)
                ? row.category
                : row.period || row.category}
            </div>
            <div>
              <strong>{row.title}</strong>
              <span>
                {[row.subtitle, row.status].filter(Boolean).join(' · ')}
              </span>
            </div>
            <Plus size={19} />
          </summary>
          <div className="record-body">
            {['certifications', 'achievements'].includes(row.collection) &&
              row.period && <p>{row.period}</p>}
            {row.location && <span className="micro">{row.location}</span>}
            <Details row={row} />
          </div>
        </details>
      ))}
    </div>
  )
}
function Section({ s, rows, profile, standalone = false }) {
  const { t } = useLanguage()
  if (s.key === 'work')
    return <Work section={s} rows={rows} standalone={standalone} />
  return (
    <section id={s.key} className={'section section-' + s.key}>
      {!standalone && (
        <div className="section-heading">
          <h2>{s.title}</h2>
        </div>
      )}
      {s.key === 'skills' ? (
        <>
          <div className="skill-groups">
            {[...rows]
              .sort(
                (a, b) =>
                  Number(a.title === t('Languages')) -
                  Number(b.title === t('Languages')),
              )
              .map((r) => (
                <div key={r.id}>
                  <h3>{r.title}</h3>
                  {r.title === t('Languages') ? (
                    <Tags values={r.tags} />
                  ) : (
                    <SkillStrip rows={[r]} t={t} />
                  )}
                  {r.summary && <p>{r.summary}</p>}
                  <ResourceLinks row={r} />
                </div>
              ))}
          </div>
        </>
      ) : s.key === 'experience' ? (
        <Timeline rows={rows} t={t} render={(row) => <Details row={row} />} />
      ) : s.key === 'activities' ? (
        <Activities rows={rows} />
      ) : s.key === 'achievements' ? (
        <PreviewList rows={rows} section={s} standalone={standalone}>
          {(items) => <RecordList rows={items} />}
        </PreviewList>
      ) : s.key === 'about' ? (
        <div className="about-grid">
          {profile && (
            <div className="bio">
              {profile.image_path && <MediaImage path={profile.image_path} />}
              <h3>{profile.title}</h3>
              {profile.details.map((v, i) => (
                <p key={i}>{v}</p>
              ))}
              <Tags values={profile.tags} />
              <ResourceLinks row={profile} />
            </div>
          )}
          <div>
            {rows
              .filter((r) => r.collection === 'education')
              .map((r) => (
                <article className="education" key={r.id}>
                  <GraduationCap size={21} />
                  <span className="eyebrow">{r.category || 'Education'}</span>
                  <h3>{r.title}</h3>
                  <strong>{r.subtitle}</strong>
                  <p>{r.period}</p>
                  {r.highlight && (
                    <p>
                      {r.highlight_label || t('GPA')} {r.highlight}
                    </p>
                  )}
                  {r.image_path && <MediaImage path={r.image_path} />}
                  <Details row={r} />
                </article>
              ))}
          </div>
        </div>
      ) : (
        <RecordList rows={rows} />
      )}
    </section>
  )
}

function FeaturedPhotos({ photos }) {
  const [selected, select] = useState('')
  const { t } = useLanguage()
  const current = photos.find((item) => item.id === selected) || photos[0]
  if (!current) return null
  return (
    <figure className="portrait" aria-label={t('Featured photos')}>
      <MediaImage
        key={current.id}
        path={current.image_path}
        alt={current.title}
        eager
      />
      {photos.length > 1 && (
        <figcaption>
          {photos.map((photo) => (
            <button
              key={photo.id}
              onClick={() => select(photo.id)}
              aria-pressed={photo.id === current.id}
              aria-label={photo.title}
            />
          ))}
        </figcaption>
      )}
    </figure>
  )
}
function Hero({ profile, sections, entries, versions }) {
  const { t } = useLanguage()
  const name = (profile?.title || 'Portfolio').split(' '),
    last = name.pop()
  const facts = entries.filter((row) => row.collection === 'metrics')
  return (
    <>
      <div className="hero" id="overview">
        <div className="hero-copy">
          {profile?.subtitle && (
            <span className="eyebrow">
              <i />
              {profile.subtitle}
            </span>
          )}
          <h1>
            {name.join(' ')}
            {name.length > 0 && ' '}
            <em>{last}</em>
            <b>.</b>
          </h1>
          {profile?.summary && <p>{profile.summary}</p>}
          <div className="hero-actions">
            {sections.some((s) => s.key === 'work') && (
              <a className="btn primary" href="#work">
                {t('Explore my work')} <ArrowDownRight size={17} />
              </a>
            )}
            {sections.some((s) => s.key === 'experience') && (
              <a className="btn secondary" href="#experience">
                {t('Experience')} <ArrowDown size={15} />
              </a>
            )}
            {profile && versions?.length > 0 && (
              <CVDownload entries={entries} versions={versions} />
            )}
          </div>
        </div>
        <FeaturedPhotos
          photos={entries.filter(
            (row) => row.collection === 'photos' && row.image_path,
          )}
        />
      </div>
      {facts.length > 0 && (
        <div className="facts">
          {facts.map((row) => (
            <div className="metric" key={row.id}>
              <strong>{row.highlight}</strong>
              <span className="micro">{row.title}</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default function Public(props) {
  return (
    <Language>
      <PublicPage {...props} />
    </Language>
  )
}
function PublicPage({ theme, page = '' }) {
  const { t, lang } = useLanguage()
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [menu, setMenu] = useState(false)
  const sequence = useRef(0)
  useScrollReveal(data)
  const refresh = useCallback(async () => {
    const id = ++sequence.current
    setBusy(true)
    try {
      const d = await portfolio.snapshot()
      if (sequence.current === id) {
        setData(d)
        setError('')
      }
    } catch (e) {
      if (sequence.current === id) {
        setError(e.message)
        setData(null)
      }
    } finally {
      if (sequence.current === id) setBusy(false)
    }
  }, [])
  useEffect(() => {
    refresh()
    const stop = portfolio.subscribe(refresh)
    const visible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    window.addEventListener('pageshow', visible)
    document.addEventListener('visibilitychange', visible)
    return () => {
      ++sequence.current
      stop()
      window.removeEventListener('pageshow', visible)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [refresh])
  const localize = (row) => displayRow(row, lang)
  const entries = (data?.entries || [])
    .map(localize)
    .filter(
      (r) => r.collection !== 'social_links' || safeLink(r.link_url, true),
    )
  const sections = (data?.sections || [])
    .map(localize)
    .filter((s) => entries.some((r) => r.section_key === s.key))
  const profile = entries.find((r) => r.collection === 'profile')
  const contact = sections.find((s) => s.key === 'contact')
  const socials = entries.filter((r) => r.collection === 'social_links')
  const didScroll = useRef(false)
  useEffect(() => {
    if (!data || didScroll.current) return
    didScroll.current = true
    const id = location.hash.slice(1)
    if (id)
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
  }, [data])
  useEffect(() => {
    if (!menu) return
    const close = (e) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menu])
  const primary = sections.filter((s) =>
    ['work', 'experience', 'about'].includes(s.key),
  )
  const collection =
    page === 'research'
      ? 'publications'
      : page === 'projects'
        ? 'projects'
        : null
  const current = sections.find((s) => s.key === (collection ? 'work' : page))
  const pageRows = entries.filter((r) =>
    collection ? r.collection === collection : r.section_key === page,
  )
  const standaloneTitle = collection
    ? page === 'research'
      ? 'Research & publications'
      : 'Projects'
    : current?.title
  useEffect(() => {
    document.title = [
      standaloneTitle,
      profile?.title || 'Portfolio',
      !page ? 'Personal portfolio' : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }, [standaloneTitle, profile?.title, page])
  const directory = [...sections.map((s) => ({ key: s.key, title: s.title }))]
  if (entries.some((r) => r.collection === 'publications'))
    directory.push({ key: 'research', title: t('Research & publications') })
  if (entries.some((r) => r.collection === 'projects'))
    directory.push({ key: 'projects', title: t('Projects') })
  return (
    <>
      <a className="skip-link" href="#main">
        {t('Skip to content')}
      </a>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href={base}>
            {profile?.title || 'Portfolio'}
          </a>
          <nav className="main-nav" aria-label="Primary navigation">
            <a href={base} aria-current={!page ? 'page' : undefined}>
              {t('Overview')}
            </a>
            {primary.map((s) => (
              <a
                key={s.key}
                aria-current={s.key === page ? 'page' : undefined}
                href={base + s.key + '/'}
              >
                {s.key === 'work'
                  ? t('Work')
                  : s.key === 'experience' && s.title === t('Work experience')
                    ? t('Experience')
                    : s.title}
              </a>
            ))}
          </nav>
          <div className="nav-tools">
            <LanguageSwitch />
            {theme}
            <span className="divider" />
            <button
              className="index-btn"
              aria-label={t('Index')}
              aria-expanded={menu}
              aria-controls="directory"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={16} /> : <Menu size={16} />}
              <span>{t('Index')}</span>
            </button>
          </div>
          {menu && (
            <nav
              id="directory"
              aria-label="Section index"
              className="directory"
            >
              <a href={base} onClick={() => setMenu(false)}>
                {t('Overview')}
                <ArrowUpRight size={14} />
              </a>
              {directory.map((s) => (
                <a
                  key={s.key}
                  href={s.key === 'contact' ? '#contact' : base + s.key + '/'}
                  onClick={() => setMenu(false)}
                >
                  {s.title}
                  <ArrowDownRight size={14} />
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>
      <main id="main" className="wrap">
        {error ? (
          <div className="screen-message" role="alert">
            <h1>{t('Portfolio unavailable')}</h1>
            <p>{error}</p>
            <button
              className="btn primary"
              onClick={() => refresh(true)}
              disabled={busy}
            >
              {t(busy ? 'Loading…' : 'Try again')}
            </button>
          </div>
        ) : !data ? (
          <div className="loading-hero" role="status">
            <Layers3 /> {t('Loading portfolio…')}
          </div>
        ) : page ? (
          <div className="standalone">
            <a className="text-link" href={base}>
              {t('← Overview')}
            </a>
            {current && pageRows.length ? (
              <>
                <h1>{collection ? t(standaloneTitle) : standaloneTitle}</h1>
                <Section
                  standalone
                  s={{ ...current, title: standaloneTitle }}
                  rows={pageRows}
                  profile={profile}
                />
              </>
            ) : (
              <div className="screen-message">
                <h1>{t('No published entries')}</h1>
                <a href={base}>{t('Explore the portfolio')}</a>
              </div>
            )}
          </div>
        ) : entries.length === 0 ? (
          <div className="screen-message">
            <h1>Portfolio</h1>
            <p>{t('There are no published entries yet.')}</p>
          </div>
        ) : (
          <>
            <Hero
              versions={data.versions}
              profile={profile}
              entries={entries}
              sections={sections}
            />
            {sections
              .filter((s) => s.key !== 'contact')
              .map((s) => (
                <Section
                  key={s.key}
                  s={s}
                  rows={entries.filter((r) => r.section_key === s.key)}
                  profile={profile}
                />
              ))}
          </>
        )}
      </main>
      <footer className="wrap footer">
        <span>{profile?.title || 'Portfolio'}</span>
        {contact && <FooterContact title={contact.title} rows={socials} />}
        <a href={base + 'admin/'}>{portfolio.remote ? 'Studio' : t('Local studio')}</a>
        <a href="#main">
          {t('Back to top')} <ArrowUp size={14} />
        </a>
      </footer>
    </>
  )
}

function FooterContact({ title, rows }) {
  const { t } = useLanguage()
  const services = ['LinkedIn', 'Email', 'GitHub', 'WhatsApp', 'ORCID']
  const serviceOf = (row) =>
    row.link_url.startsWith('mailto:')
      ? 'Email'
      : services.find(
          (name) => name.toLowerCase() === row.title.trim().toLowerCase(),
        )
  return (
    <nav
      className="footer-social"
      id="contact"
      aria-label={title}
      tabIndex={-1}
    >
      <strong>{title}</strong>
      {services.map((name) => {
        const item = rows.find((row) => serviceOf(row) === name)
        const icon =
          name === 'Email' ? (
            <Mail size={20} />
          ) : name === 'LinkedIn' ? (
            <span className="linkedin-mark">in</span>
          ) : (
            <img
              src={base + 'icons/' + name.toLowerCase() + '.svg'}
              width="20"
              height="20"
              alt=""
            />
          )
        return item ? (
          <a
            key={name}
            aria-label={name}
            title={name}
            href={safeLink(item.link_url, true)}
            target={item.link_url.startsWith('mailto:') ? undefined : '_blank'}
            rel="noreferrer"
          >
            {icon}
          </a>
        ) : (
          <span
            key={name}
            role="img"
            aria-label={name + ' · ' + t('Contact not configured')}
            title={name + ' · ' + t('Contact not configured')}
          >
            {icon}
          </span>
        )
      })}
      {rows
        .filter((row) => !serviceOf(row))
        .map((row) => (
          <a
            key={row.id}
            title={row.title}
            aria-label={row.title}
            href={safeLink(row.link_url)}
            target="_blank"
            rel="noreferrer"
          >
            <Globe size={19} />
          </a>
        ))}
    </nav>
  )
}
