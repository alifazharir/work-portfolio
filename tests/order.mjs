import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = new URL(process.env.PORTFOLIO_TEST_URL || 'http://127.0.0.1:5173/')
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname))
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: touch ? 390 : 1280, height: 800 },
      hasTouch: touch,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(15000)
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    const first = p.locator('.order-dialog strong').first()
    const wait = async (title) =>
      p.waitForFunction(
        (t) =>
          document.querySelector('.order-dialog strong')?.textContent === t,
        title,
      )
    async function open() {
      await p.goto(new URL('admin/', base).href)
      await click('Proyek')
      await click('Atur urutan')
      await first.waitFor()
    }
    await p.goto(new URL('admin/', base).href)
    await p.locator('.admin-row').first().waitFor()
    assert.equal(await p.locator('.order-grip').count(), 0)
    await click('Proyek')
    const titles = p.locator('.project-rows h3')
    await titles.first().waitFor()
    const before = await titles.allTextContents()
    {
      const grips = p.locator('.project-rows .order-grip')
      await grips
        .nth(1)
        .evaluate((el) =>
          el.scrollIntoView({ block: 'center', behavior: 'instant' }),
        )
      const box = await grips.nth(1).boundingBox()
      const x = box.x + 14,
        y = box.y + 20,
        distance = box.y - (await grips.first().boundingBox()).y
      if (touch) {
        const c = await p.context().newCDPSession(p)
        for (const [type, offset] of [
          ['touchStart', 0],
          ['touchMove', -40],
          ['touchMove', -distance],
          ['touchEnd', -distance],
        ])
          await c.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + offset }],
          })
      } else {
        await p.mouse.move(x, y)
        await p.mouse.down()
        await p.mouse.move(x, y - 76, { steps: 6 })
        await p.mouse.up()
      }

      await p.getByRole('status').waitFor()
      await p.reload()
      await click('Proyek')
      await titles.first().waitFor()
      assert.deepEqual(await titles.allTextContents(), [
        before[1],
        before[0],
        ...before.slice(2),
      ])
      await grips.first().press('ArrowDown')
      await p.getByRole('status').waitFor()
      console.log('PASS inline', touch ? 'touch' : 'mouse')
    }
    await open()
    const original = await first.textContent()
    const second = await p.locator('.order-dialog strong').nth(1).textContent()
    const box = await p
      .locator('.order-dialog .order-grip')
      .nth(1)
      .boundingBox()
    const x = box.x + 14,
      y = box.y + 38
    if (touch) {
      const c = await p.context().newCDPSession(p)
      for (const [type, offset] of [
        ['touchStart', 0],
        ['touchMove', -40],
        ['touchMove', -76],
        ['touchEnd', -76],
      ])
        await c.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + offset }],
        })
    } else {
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x, y - 76, { steps: 6 })
      await p.mouse.up()
    }
    await wait(second)
    assert.equal(
      await p
        .locator('.order-dialog')
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
      true,
    )
    await click('Simpan urutan')
    await p.getByRole('status').waitFor()
    await open()
    await wait(second)
    await click('Turunkan ' + second)
    await wait(original)
    await click('Batal')
    await click('Atur urutan')
    await wait(second)
    await click('Batal')
    await p.goto(base.href)
    await p.locator('.work-card h3').first().waitFor()
    assert.equal(await p.locator('.work-card h3').first().textContent(), second)
    console.log('PASS', touch ? 'touch' : 'mouse', second)
    await p.close()
  }
} finally {
  await browser.close()
}
