import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const url = new URL(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:5173/')
if (!['localhost', '127.0.0.1'].includes(url.hostname))
  throw new Error('Use a local test server for this suite.')
if (!url.pathname.endsWith('/')) url.pathname += '/'
const base = url.href
const browser = await chromium.launch({
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
  headless: true,
})
const errors = []
const context = await browser.newContext({
  viewport: { width: 1440, height: 980 },
  colorScheme: 'light',
  reducedMotion: 'reduce',
})
context.on('page', (page) =>
  page.on('pageerror', (error) => errors.push(error.message)),
)
const page = await context.newPage(),
  admin = await context.newPage()
const evidence = process.env.PORTFOLIO_SCREENSHOTS
async function capture(tab, name) {
  if (!evidence) return
  await mkdir(evidence, { recursive: true })
  await tab.screenshot({ path: join(evidence, name + '.png') })
}
const click = (tab, name) =>
  tab.getByRole('button', { name, exact: true }).click()
const heading = (tab, name) =>
  tab.getByRole('heading', { name, exact: true }).waitFor()
const untilGone = (locator) => locator.waitFor({ state: 'hidden' })
try {
  await page.goto(base, { waitUntil: 'networkidle' })
  await heading(page, 'Alif Azhari.')
  assert.equal(await page.locator('html').getAttribute('lang'), 'id')
  await heading(page, 'Karya pilihan')
  assert.equal(await page.locator('.work-card').count(), 3)
  await heading(page, 'Risiko kardiovaskular')
  await heading(page, 'Group Pricing L&H Intern')
  await heading(page, 'Sertifikasi')
  await heading(page, 'Prestasi')
  await click(page, 'English')
  await heading(page, 'Selected work')
  await page.evaluate(() => document.fonts.ready)
  const work = page.locator('#work')
  const achievements = page.locator('#achievements')
  assert.equal(
    await work.locator('h3').nth(2).innerText(),
    'Cardiovascular risk',
  )
  assert.equal(await page.locator('#recognition .record').count(), 2)
  assert.equal(await achievements.locator('.record').count(), 3)
  await click(achievements, 'Show all')
  assert.equal(await achievements.locator('.record').count(), 7)
  await click(achievements, 'Show less')
  await click(work, 'Show all')
  assert.equal(await page.locator('.work-card').count(), 9)
  assert.equal(
    await work.locator('h3').nth(5).innerText(),
    'ASEAN market forecasting',
  )
  assert.equal(await page.locator('main #contact').count(), 0)
  assert.equal(
    await page.locator('footer #contact strong').innerText(),
    'Contact',
  )
  assert.equal(
    await page.locator('footer [aria-label=LinkedIn]').getAttribute('href'),
    'https://www.linkedin.com/in/alif-azhari-2b0188220/',
  )
  assert.deepEqual(
    await page
      .locator('main > section')
      .evaluateAll((list) => list.map((n) => n.id)),
    [
      'about',
      'work',
      'experience',
      'recognition',
      'achievements',
      'activities',
      'skills',
    ],
  )
  assert.equal(await page.locator('[data-waiting]').count(), 0)
  assert.equal(
    await page
      .locator('.footer-social a[aria-label=GitHub]')
      .getAttribute('href'),
    'https://github.com/alifazharir',
  )
  assert.match(
    await page
      .locator('.footer-social a[aria-label=WhatsApp]')
      .getAttribute('href'),
    /^https:\/\/wa\.me\/628\d+$/,
  )
  assert.equal(
    await page
      .locator('.skill-groups>div')
      .filter({ hasText: 'Professional skills' })
      .locator('img,svg')
      .count(),
    0,
  )
  await capture(page, 'desktop')
  assert.equal(await page.locator('.metric').count(), 4)
  await page.locator('.portrait img').evaluate((img) => img.decode())
  assert.ok(
    await page.locator('.portrait img').evaluate((img) => img.naturalWidth > 0),
  )
  assert.equal(await page.locator('.institution img').count(), 5)
  await click(page, 'Projects')
  await click(work, 'Show all')
  assert.equal(await page.locator('.work-card').count(), 7)
  await page.locator('.work-card').first().click()
  await heading(page.getByRole('dialog'), 'Findes Lasiwala App')
  await page.locator('.entry-gallery button').first().click()
  await page.locator('.viewer img').evaluate((i) => i.decode())
  assert.match(
    await page.locator('.viewer img').getAttribute('src'),
    /findes-dashboard/,
  )
  await page.keyboard.press('ArrowRight')
  await page.locator('.viewer img').evaluate((i) => i.decode())
  assert.match(
    await page.locator('.viewer img').getAttribute('src'),
    /findes-item/,
  )
  await page.keyboard.press('Escape')
  await heading(page.getByRole('dialog'), 'Findes Lasiwala App')
  await page.keyboard.press('Escape')
  const rail = page.locator('.career-rail')
  assert.equal(
    await rail.locator('article:last-child strong').innerText(),
    'IndonesiaRe',
  )
  assert.equal(await rail.getByText(/AAID/).count(), 0)
  assert.equal(await page.locator('.activity-card').count(), 6)
  assert.ok(
    await rail.evaluate(
      (el) =>
        el.scrollLeft > 0 &&
        el.scrollWidth - el.clientWidth - el.scrollLeft < 3,
    ),
  )
  await click(page, 'Previous experience')
  assert.ok(
    await rail.evaluate(
      (el) => el.scrollLeft < el.scrollWidth - el.clientWidth,
    ),
  )
  await click(page, 'Next experience')
  await rail
    .locator('article')
    .nth(3)
    .getByRole('button', { name: /View photos/ })
    .click()
  await page.locator('.viewer img').evaluate((i) => i.decode())
  await click(page, 'Next image')
  await click(page, 'Close image')
  await page.locator('#activities').scrollIntoViewIfNeeded()
  await capture(page, 'organizations')
  await page.locator('.activity-card').first().press('Enter')
  await heading(page.getByRole('dialog'), 'Assistant VP of Research')
  await click(page, 'Close details')
  assert.equal(await page.locator('dialog').count(), 0)
  const credential = page
    .locator('.record')
    .filter({ hasText: 'Intensive Excel Bootcamp' })
  await credential.locator('summary').click()
  await credential.locator('.entry-gallery button').click()
  assert.ok(
    await page.locator('.viewer img').evaluate(async (i) => {
      await i.decode()
      return i.naturalWidth > 700
    }),
  )
  await page.keyboard.press('Escape')
  await credential.locator('summary').click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(base)
  await heading(page, 'Selected work')
  assert.ok((await page.locator('.activity-card[data-waiting]').count()) > 0)
  await page
    .locator('#activities')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(
    () =>
      document
        .querySelector('.activity-card')
        ?.getAnimations()
        .some((a) => a.playState === 'running'),
    null,
    { timeout: 5000 },
  )
  await page
    .locator('.activity-card')
    .first()
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  assert.equal(
    await page
      .locator('.activity-card')
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
    '1',
  )
  await click(page, 'Index')
  await page
    .getByRole('navigation', { name: 'Section index' })
    .getByRole('link', { name: 'Contact', exact: true })
    .click()
  await page.waitForFunction(
    () =>
      location.hash === '#contact' &&
      document.querySelector('footer').getBoundingClientRect().bottom <=
        innerHeight + 3,
  )
  assert.equal(await page.locator('.motion-control').count(), 0)
  assert.equal(await page.locator('.skill-track').count(), 4)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('[data-waiting]'))
  assert.equal(await page.locator('[data-waiting]').count(), 0)
  await click(page, 'Use dark mode')
  await page.reload()
  await heading(page, 'Alif Azhari.')
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await click(page, 'Use light mode')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'overflow at ' + width,
    )
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => scrollTo(0, 0))
  await capture(page, 'mobile')
  await click(page, 'Index')
  await page
    .getByRole('navigation', { name: 'Section index' })
    .getByRole('link', { name: 'Skills & tools' })
    .click()
  await heading(page, 'Skills & tools')
  assert.equal(new URL(page.url()).pathname, url.pathname + 'skills/')
  for (const route of [
    'about',
    'projects',
    'research',
    'experience',
    'recognition',
    'achievements',
    'activities',
    'skills',
    'work',
    'contact',
    'admin',
  ]) {
    const response = await page.goto(base + route + '/')
    assert.equal(response.status(), 200, route)
    await page.locator('main h1').waitFor()
    if (route === 'contact') {
      assert.equal(new URL(page.url()).hash, '#contact')
      await page.locator('footer #contact').waitFor()
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      route + ' mobile overflow',
    )
  }
  await admin.goto(base + 'admin/')
  await heading(admin, 'Studio portofolio')
  await admin.getByRole('button', { name: 'Sunting Claim Intern' }).waitFor()
  await capture(admin, 'studio')
  await click(admin, 'Proyek')
  await click(admin, 'Tambah entri')
  const dialog = admin.getByRole('dialog')
  await dialog
    .getByLabel('Judul', { exact: true })
    .fill('Browser workflow check')
  await dialog
    .getByLabel('Ringkasan', { exact: true })
    .fill('Ringkasan uji yang baru.')
  await dialog.getByLabel('Kategori', { exact: true }).fill('Proyek terapan')
  await dialog
    .getByLabel('Instansi atau subjudul', { exact: true })
    .fill('Projects')
  await dialog
    .getByLabel('Gambar (WebP, JPEG, PNG)', { exact: false })
    .setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9l8AAAAASUVORK5CYII=',
        'base64',
      ),
    })
  await dialog
    .getByLabel('Dokumen pendukung (PDF)', { exact: false })
    .setInputFiles({
      name: 'attachment.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%%EOF\n'),
    })
  await dialog.getByLabel('Gambar galeri', { exact: false }).setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9l8AAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await dialog.getByLabel('Keterangan gambar 1').fill('Research')
  await click(dialog, 'Versi Inggris')
  assert.equal(await dialog.locator('.form-grid').isVisible(), false)
  assert.equal(
    await dialog.getByLabel('Kategori dalam bahasa Inggris').inputValue(),
    'Applied project',
  )
  assert.equal(
    await dialog
      .getByLabel('Instansi atau subjudul dalam bahasa Inggris')
      .inputValue(),
    '',
  )
  await dialog
    .getByLabel('Ringkasan dalam bahasa Inggris')
    .fill('Local draft for the browser test.')
  await dialog
    .getByLabel('Keterangan gambar 1 dalam bahasa Inggris')
    .fill('Studio gallery sample')
  await click(dialog, 'Teks utama')
  assert.equal(
    await dialog
      .getByRole('textbox', { name: 'Ringkasan', exact: true })
      .inputValue(),
    'Ringkasan uji yang baru.',
  )
  await click(dialog, 'Versi Inggris')
  await click(dialog, 'Simpan perubahan')
  await untilGone(dialog)
  await admin
    .getByRole('button', {
      name: 'Terbitkan Browser workflow check',
      exact: true,
    })
    .waitFor()
  await page.goto(base + 'projects/')
  await heading(page, 'Projects')
  assert.equal(
    await page.getByRole('heading', { name: 'Browser workflow check' }).count(),
    0,
  )
  await click(admin, 'Terbitkan Browser workflow check')
  const card = page
    .locator('.work-card')
    .filter({ hasText: 'Browser workflow check' })
  await card.waitFor()
  await card.scrollIntoViewIfNeeded()
  await card.locator('img').waitFor()
  await card.click()
  const detail = page.getByRole('dialog')
  await detail
    .getByText('Local draft for the browser test.', { exact: true })
    .waitFor()
  await detail.getByText('Applied project', { exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await click(page, 'Bahasa Indonesia')
  await heading(page, 'Proyek')
  await card.click()
  await detail.getByText('Ringkasan uji yang baru.', { exact: true }).waitFor()
  await detail.getByText('Proyek terapan', { exact: true }).waitFor()
  await detail.getByText('Projects', { exact: true }).waitFor()
  await detail.getByRole('button', { name: 'Research', exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await click(page, 'English')
  await heading(page, 'Projects')
  await card.click()
  await click(page, 'Studio gallery sample')
  await page.locator('.viewer img').waitFor()
  await page.keyboard.press('Escape')
  const download = page.waitForEvent('download')
  await click(page, 'Supporting document')
  assert.equal(
    (await download).suggestedFilename(),
    'Browser workflow check.pdf',
  )
  await page.keyboard.press('Escape')
  await click(admin, 'Sunting Browser workflow check')
  await click(dialog, 'Versi Inggris')
  assert.equal(
    await dialog.getByLabel('Ringkasan dalam bahasa Inggris').inputValue(),
    'Local draft for the browser test.',
  )
  await click(dialog, 'Teks utama')
  await click(dialog, 'Hapus gambar galeri 1')
  await dialog
    .getByLabel('Judul', { exact: true })
    .fill('Revised browser entry')
  await click(dialog, 'Simpan perubahan')
  await untilGone(dialog)
  await heading(page, 'Revised browser entry')
  await page.reload()
  await heading(page, 'Revised browser entry')
  await page
    .locator('.work-card')
    .filter({ hasText: 'Revised browser entry' })
    .click()
  assert.equal(await page.getByText('Studio gallery sample').count(), 0)
  await page.keyboard.press('Escape')
  const second = await context.newPage()
  await second.goto(base + 'admin/')
  await click(second, 'Proyek')
  await click(second, 'Sunting Revised browser entry')
  await click(admin, 'Jadikan draf Revised browser entry')
  await untilGone(page.getByRole('heading', { name: 'Revised browser entry' }))
  await click(second.getByRole('dialog'), 'Simpan perubahan')
  assert.match(
    await second.getByRole('alert').innerText(),
    /Entri ini berubah di tab lain/,
  )
  await second.close()
  admin.once('dialog', (d) => d.accept())
  await click(admin, 'Hapus Revised browser entry')
  await untilGone(
    admin.getByRole('button', { name: 'Sunting Revised browser entry' }),
  )
  await click(admin, 'Urutan bagian')
  await click(admin, 'Sunting Prestasi')
  await dialog.getByLabel('Jumlah yang tampil di beranda').fill('2')
  await click(dialog, 'Simpan perubahan')
  await untilGone(dialog)
  await page.goto(base)
  await heading(page, 'Achievements')
  assert.equal(await achievements.locator('.record').count(), 2)
  assert.equal(await page.locator('#recognition .record').count(), 2)
  await click(admin, 'Sunting Keahlian & perangkat')
  await dialog.getByLabel('Urutan tampilan').fill('-5')
  await click(dialog, 'Simpan perubahan')
  await untilGone(dialog)
  await page.goto(base)
  await heading(page, 'Alif Azhari.')
  assert.equal(
    await page.locator('main>.section').first().getAttribute('id'),
    'skills',
  )
  await click(admin, 'Jadikan draf Keahlian & perangkat')
  await untilGone(page.locator('#skills'))
  const visitor = await browser.newContext(),
    fresh = await visitor.newPage()
  await fresh.goto(base)
  await heading(fresh, 'Alif Azhari.')
  assert.equal(
    await fresh.locator('main>.section').first().getAttribute('id'),
    'about',
  )
  assert.equal(await fresh.locator('#skills').count(), 1)
  await visitor.close()
  await page.route('**/content/records.json', (route) =>
    route.fulfill({ status: 503, body: 'Unavailable' }),
  )
  await page.reload()
  await heading(page, 'Portfolio unavailable')
  await page.unroute('**/content/records.json')
  await click(page, 'Try again')
  await heading(page, 'Alif Azhari.')
  assert.deepEqual(errors, [])
  console.log(
    'PASS: public pages, direct routes, five widths, themes, reduced motion, work filters and dialogs, timeline, browser-local CRUD, uploads/download, publish/unpublish, cross-tab updates, concurrent save protection, section order, browser isolation and loading recovery.',
  )
} finally {
  await browser.close()
}
