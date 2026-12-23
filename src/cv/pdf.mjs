import { PDFDocument, StandardFonts, grayscale } from 'pdf-lib'

// Measurements in points from the supplied Word file (US Letter).
const left = 72,
  right = 540.2,
  top = 792 - 74.7,
  bottom = 82.85
const width = right - left
const body = 11,
  leading = 12.7

export async function renderPdf(content, title, typefaces) {
  const doc = await PDFDocument.create()
  doc.setTitle(title + ' | ' + content.name)
  doc.setAuthor(content.name)
  doc.setLanguage(content.label === 'Profil' ? 'id-ID' : 'en-US')
  if (typefaces) doc.registerFontkit(typefaces.kit)
  const faces = typefaces?.fonts || [
    StandardFonts.TimesRoman,
    StandardFonts.TimesRomanBold,
    StandardFonts.TimesRomanItalic,
  ]
  const [regular, bold, italic] = await Promise.all(
    faces.map((face) =>
      doc.embedFont(face, { subset: true, features: { liga: false } }),
    ),
  )
  const supported = new Set(regular.getCharacterSet())
  function clean(value) {
    return Array.from(
      value.normalize('NFC').replace(/\s+/g, ' ').trim(),
      (char) => {
        if (supported.has(char.codePointAt(0))) return char
        return char
          .normalize('NFD')
          .replace(/\p{Mark}/gu, '')
          .replace(/[^ -~]/gu, '?')
      },
    ).join('')
  }
  let page = doc.addPage([612, 792])
  let y = top
  function reserve(space) {
    if (y - space < bottom && y < top) {
      page = doc.addPage([612, 792])
      y = top
    }
  }
  const measure = (text, font = regular, size = body) =>
    font.widthOfTextAtSize(text, size)
  function text(value, x, font = regular, size = body, color = 0) {
    if (value)
      page.drawText(value, {
        x,
        y: y - size,
        font,
        size,
        color: grayscale(color),
      })
  }
  function wrap(value, font = regular, max = width, size = body) {
    const lines = []
    let line = ''
    for (const word of clean(value).split(' ')) {
      const candidate = line ? line + ' ' + word : word
      if (measure(candidate, font, size) <= max) {
        line = candidate
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const char of word) {
        if (measure(line + char, font, size) > max) {
          lines.push(line)
          line = ''
        }
        line += char
      }
    }
    if (line) lines.push(line)
    return lines
  }
  function centered(value, size) {
    for (const line of wrap(value, regular, width, size)) {
      text(
        line,
        left + (width - measure(line, regular, size)) / 2,
        regular,
        size,
      )
      y -= size * 1.18
    }
  }
  function heading(label) {
    text(label, left, bold, 14)
    y -= 17
    page.drawLine({
      start: { x: left, y },
      end: { x: right, y },
      thickness: 1.35,
    })
    y -= 6
  }
  centered(content.name, 20)
  y -= 0.7
  centered(content.contacts.join(' | '), 12)
  y -= 11.45
  if (content.description) {
    heading(content.label)
    const lines = wrap(content.description)
    for (const [index, line] of lines.entries()) {
      reserve(leading)
      const words = line.split(' ')
      if (index === lines.length - 1 || words.length < 3) text(line, left)
      else {
        let x = left
        const gap = (width - measure(line)) / (words.length - 1) + measure(' ')
        for (const word of words) {
          text(word, x)
          x += measure(word) + gap
        }
      }
      y -= leading
    }
    y -= 10.55
  }

  // Each line holds independent runs, so dates stay aligned and selectable.
  function itemLines(item, kind) {
    const lines = []
    const title = clean(item.title)
    const date = clean(item.period || '')
    const location = item.location ? ' – ' + clean(item.location) : ''
    const dateWidth = measure(date)
    const skill = kind === 'skills'
    if (skill) {
      const prefix = title + ', '
      const offset = measure(prefix, bold)
      const words = clean(item.text || '').split(' ')
      let first = ''
      if (offset < width - 18) {
        while (words.length && offset + measure(first + words[0]) <= width - 18)
          first += words.shift() + ' '
        lines.push([
          ['•', left + 3, regular],
          [prefix, left + 18, bold],
          [first.trim(), left + 18 + offset, regular],
        ])
      } else {
        for (const line of wrap(title, bold, width - 18))
          lines.push([[line, left + 18, bold]])
      }
      for (const line of wrap(words.join(' '), regular, width - 18))
        lines.push([[line, left + 18, regular]])
      return lines
    }
    const compact = measure(title + location, bold) + dateWidth + 12 <= width
    const alignDate = !compact && !location && date && dateWidth < width / 2
    const titleLines = wrap(
      title,
      bold,
      alignDate ? width - dateWidth - 12 : width,
    )
    for (const [i, line] of titleLines.entries()) {
      const runs = [[line, left, bold]]
      if (compact && location)
        runs.push([location, left + measure(line, bold), bold, 0.5])
      if ((compact || alignDate) && !i && date)
        runs.push([date, right - dateWidth, regular])
      lines.push(runs)
    }
    if (!compact && !alignDate) {
      if (location)
        for (const line of wrap(location.trim(), bold))
          lines.push([[line, left, bold, 0.5]])
      if (date)
        for (const line of wrap(date))
          lines.push([[line, right - measure(line), regular]])
    }
    if (item.role)
      for (const line of wrap(item.role, italic))
        lines.push([[line, left, italic]])
    if (item.text)
      for (const line of wrap(item.text, regular, width))
        lines.push([[line, left, regular]])
    for (const bullet of item.bullets || []) {
      for (const [i, line] of wrap(bullet, regular, width - 18).entries()) {
        lines.push([
          [i ? '' : '•', left + 3, regular],
          [line, left + 18, regular],
        ])
      }
    }
    return lines
  }
  for (const group of content.groups) {
    const blocks = group.items.map((item) => itemLines(item, group.kind))
    const total =
      23 +
      blocks.reduce(
        (sum, block) =>
          sum + block.length * leading + (group.kind === 'skills' ? 2 : 7),
        0,
      )
    if (total < 230 || group.kind === 'skills')
      reserve(Math.min(total, top - bottom))
    for (const [i, block] of blocks.entries()) {
      reserve(
        (i ? 0 : 23) + Math.min(block.length * leading, top - bottom - 24),
      )
      if (!i) heading(group.label)
      for (const runs of block) {
        reserve(leading)
        for (const [value, x, font, color] of runs)
          text(value, x, font, body, color)
        y -= leading
      }
      y -= group.kind === 'skills' ? 2 : 7
    }
    y -= 4
  }
  return doc.save()
}
