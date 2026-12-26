import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pages } from '../src/routes.mjs'
const browser = await chromium.launch({ channel: 'chrome' })
const base = 'http://localhost:3000/'
const errors = []
try {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().split('?')[0])
  })
  p.setDefaultTimeout(40000)
  for (const route of ['', ...pages, 'admin']) {
    console.log('Checking',route)
    await p.goto(base + (route ? route + '/' : ''))
    if (route === 'admin') {
      await p.getByText('Masuk dengan GitHub').waitFor()
      assert.equal(await p.locator('.studio').count(), 0)
    } else {
      await p.locator('main section,main #overview,main article').first().waitFor({ state: 'attached' })
      assert.ok((await p.locator('main').innerText()).length > 20)
    }
    console.log(route || 'home', 'OK')
    if (!route) {
      await p.getByRole('button', { name: 'Unduh CV', exact: true }).click()
      for (const name of ['Actuarial Pricing', 'Data Analyst']) {
        const [file] = await Promise.all([
          p.waitForEvent('download'),
          p.getByRole('button', { name: new RegExp(name) }).click(),
        ])
        assert.equal(await file.failure(), null)
        console.log(file.suggestedFilename())
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
