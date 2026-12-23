import { displayRow } from '../data/localization.mjs'

export const sections = {
  education: ['Pendidikan', 'Education'],
  experiences: ['Pengalaman Kerja', 'Work Experience'],
  achievements: ['Prestasi', 'Achievements'],
  activities: ['Pengalaman Organisasi', 'Organizational Experience'],
  projects: ['Proyek', 'Projects'],
  publications: ['Riset dan Publikasi', 'Research and Publications'],
  certifications: ['Sertifikasi', 'Certifications'],
  skills: ['Kemampuan', 'Skills'],
}

export function startingItems(entries) {
  return Object.fromEntries(
    Object.keys(sections).map((kind) => [
      kind,
      entries
        .filter((row) => row.collection === kind)
        .slice(0, 3)
        .map((row) => row.id),
    ]),
  )
}

export function cvContent(version, entries, lang) {
  const en = lang === 'en'
  const profile = entries.find((row) => row.collection === 'profile')
  if (!profile) throw new Error('Profil belum diterbitkan.')
  const contacts = entries.filter((row) => row.collection === 'social_links')
  const link = (name) =>
    contacts.find((row) => row.title.toLowerCase() === name)?.link_url
  const phone = link('whatsapp')?.match(/wa\.me\/(\d+)/)?.[1]
  const email = link('email')?.replace(/^mailto:/, '')
  const byId = new Map(entries.map((row) => [row.id, row]))
  const groups = []
  for (const [kind, labels] of Object.entries(sections)) {
    const items = []
    for (const id of version.items[kind] || []) {
      const source = byId.get(id)
      if (!source || source.collection !== kind) continue
      const row = displayRow(source, lang)
      const {
        title,
        subtitle,
        period,
        location,
        summary,
        details,
        tags,
        highlight,
        highlight_label,
      } = row
      const item = { title, period }
      switch (kind) {
        case 'education':
          item.title = subtitle || title
          item.location = location
          item.role = [
            subtitle && title,
            highlight &&
              (highlight_label || (en ? 'GPA' : 'IPK')) + ' ' + highlight,
          ]
            .filter(Boolean)
            .join(', ')
          break
        case 'experiences':
        case 'activities':
          item.title = subtitle || title
          item.role = subtitle && title
          if (kind === 'experiences') {
            item.location = location
            item.bullets = details.length ? details : summary ? [summary] : []
          }
          break
        case 'skills':
          item.text = tags.join(', ') || summary
          break
        case 'projects':
          item.title = row.short_title || title
          item.text = summary
          break
        case 'publications':
        case 'certifications':
          item.role = [subtitle, row.status].filter(Boolean).join(' · ')
          break
        case 'achievements':
          item.role =
            row.status &&
            subtitle?.toLowerCase().includes(row.status.toLowerCase())
              ? subtitle
              : [row.status, subtitle].filter(Boolean).join(' · ')
          break
      }
      items.push(item)
    }
    if (items.length) groups.push({ kind, label: labels[Number(en)], items })
  }
  const school = entries.find((r) => r.collection === 'education' && r.location)
  return {
    name: (profile.full_name || profile.title).toUpperCase(),
    contacts: [
      school?.location && school.location + ', Indonesia',
      phone && '+' + phone,
      email,
      link('linkedin')
        ?.replace(/^https?:\/\/(www\.)?/, '')
        .replace(/\/$/, ''),
    ].filter(Boolean),
    label: en ? 'Profile' : 'Profil',
    description:
      (en && version.description_en) ||
      version.description ||
      displayRow(profile, lang).summary,
    groups,
  }
}

export const filename = (version, lang) =>
  'CV-Alif-Azhari-' +
  version.name.replace(/[^a-z0-9]+/gi, '-') +
  '-' +
  lang.toUpperCase() +
  '.pdf'
