import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'

const base = new URL(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:5173/')
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname))
const browser = await chromium.launch({ channel: 'chrome' })
const ctx = await browser.newContext({
  reducedMotion: 'reduce',
  viewport: { width: 1105, height: 700 },
})
const errors = [],
  requests = []
ctx.on('page', (page) => {
  page.setDefaultTimeout(14000)
  page.on('pageerror', (e) => errors.push(e.message))
})
ctx.on('request', (req) => requests.push(req.url()))
const admin = await ctx.newPage(),
  home = await ctx.newPage()
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
async function download(p, button) {
  const [file] = await Promise.all([
    p.waitForEvent('download', { timeout: 15000 }),
    button.click(),
  ])
  const buffer = await readFile(await file.path())
  const doc = await PDFDocument.load(buffer)
  assert.ok(doc.getPageCount() >= 1)
  if (process.env.PORTFOLIO_SCREENSHOTS)
    await file.saveAs(
      process.env.PORTFOLIO_SCREENSHOTS + '/' + file.suggestedFilename(),
    )
  return { file: file.suggestedFilename(), buffer, doc }
}
const capture = async (p, name) => {
  if (process.env.PORTFOLIO_SCREENSHOTS)
    await p.screenshot({
      path: process.env.PORTFOLIO_SCREENSHOTS + '/' + name + '.png',
    })
}
const open = async (p) => {
  await p.goto(new URL('admin/', base).href)
  await click(p, 'CV Builder')
  await p.locator('.cv-description textarea').waitFor()
}
const dialog = home.getByRole('dialog')
try {
  await home.goto(base.href)
  await home.getByRole('heading', { name: 'Alif Azhari.' }).waitFor()
  await home.evaluate(() => document.fonts.ready)
  assert.ok(!requests.some((url) => /\/pdf-.*js|\.pdf$/.test(url)))
  await capture(home, 'cv-home')
  for (const lang of ['ID', 'EN']) {
    if (lang === 'EN') await click(home, 'English')
    await click(home, lang === 'ID' ? 'Unduh CV' : 'Download CV')
    if (lang === 'ID') await capture(home, 'cv-menu')
    for (const name of ['Actuarial Pricing', 'Data Analyst']) {
      const result = await download(
        home,
        dialog.getByRole('button', { name: new RegExp(name) }),
      )
      assert.ok(result.file.endsWith(lang + '.pdf'))
      assert.equal(result.doc.getPageCount(), 2)
      if (process.env.CHECK_STATIC)
        assert.ok(
          result.buffer.equals(await readFile('cv-assets/' + result.file)),
          result.file,
        )
      console.log(result.file, result.buffer.length)
    }
    await home.keyboard.press('Escape')
  }
  await click(home, 'Bahasa Indonesia')
  await open(admin)
  await admin
    .locator('.cv-builder')
    .evaluate((el) =>
      el.scrollIntoView({ block: 'start', behavior: 'instant' }),
    )
  await admin.evaluate(() => scrollBy(0, -90))
  await capture(admin, 'cv-studio')
  assert.equal(await admin.locator('.cv-group[open] input:checked').count(), 3)
  const other = await ctx.newPage()
  await open(other)
  await admin.getByRole('switch', { name: /Claim Intern/ }).click()
  await admin
    .locator('.cv-description textarea')
    .fill('Contoh perubahan profil untuk uji CV.')
  await click(admin, 'Simpan versi')
  await admin.getByRole('status').waitFor()
  await other.getByRole('switch', { name: /Claim Intern/ }).click()
  await admin.locator('.cv-description textarea').fill('Deskripsi versi kedua.')
  await click(admin, 'Simpan versi')
  await admin.getByRole('status').waitFor()
  await click(other, 'Simpan versi')
  await other.getByRole('alert').waitFor()
  await other.close({ runBeforeUnload: false })
  await open(admin)
  assert.equal(
    await admin.getByRole('switch', { name: /Claim Intern/ }).isChecked(),
    false,
  )
  await admin
    .getByLabel('Versi CV', { exact: true })
    .selectOption({ label: 'Data Analyst' })
  assert.equal(await admin.locator('.cv-group[open] input:checked').count(), 3)
  await click(admin, 'Tambah versi')
  await admin.getByLabel('Jenis CV').selectOption({ label: 'Risk Management' })
  for (const list of await admin.locator('.cv-group').all()) {
    const count = await list.locator('input').count()
    assert.equal(
      await list.locator('input:checked').count(),
      Math.min(3, count),
    )
  }
  await click(admin, 'Simpan versi')
  await admin.getByRole('status').waitFor()
  await click(home, 'Unduh CV')
  await dialog.getByText('Risk Management').waitFor()
  const local = await download(
    home,
    dialog.getByRole('button', { name: /Actuarial Pricing/ }),
  )
  assert.ok(local.buffer.length > 1000)
  await download(home, dialog.getByRole('button', { name: /Risk Management/ }))
  await home.keyboard.press('Escape')
  admin.once('dialog', (d) => d.accept())
  await click(admin, 'Hapus versi Risk Management')
  await click(admin, 'Simpan versi')
  await admin.getByRole('status').waitFor()
  await home.reload()
  await click(home, 'Unduh CV')
  assert.equal(await dialog.getByText('Risk Management').count(), 0)
  await home.keyboard.press('Escape')
  for (const p of [home, admin]) {
    await p.setViewportSize({ width: 360, height: 760 })
    if (p === admin) await p.locator('.cv-builder').scrollIntoViewIfNeeded()
    else await click(home, 'Unduh CV')
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    await capture(p, p === home ? 'cv-phone' : 'cv-studio-phone')
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS versions, sections, persistence, conflicts, public PDF downloads, mobile',
  )
} finally {
  await browser.close()
}
