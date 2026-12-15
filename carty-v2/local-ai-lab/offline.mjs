import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const server = spawn('python', [process.argv[2] || 'serve.py', '--no-browser'])
let browser
try {
  const [data] = await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('server unavailable')
    }),
  ])
  const url = String(data).trim()
  assert.equal(url, 'http://127.0.0.1:8739/carty-v2/index.html?localAI=qwen')
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  for (const mobile of [true, false]) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const external = [],
      errors = []
    context.on('request', (r) => {
      if (
        /^https?:/.test(r.url()) &&
        !r.url().startsWith('http://127.0.0.1:8739/')
      )
        external.push(r.url())
    })
    const page = await context.newPage()
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 180))
    })
    page.on('dialog', (d) => d.accept())
    await page.goto(mobile ? url.replace('qwen', 'e5') : url)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    const button = page.locator('#qwen-mode')
    const bounds = await button.boundingBox()
    console.log({ mobile, bounds })
    assert(
      bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width,
    )
    const t = performance.now()
    await button.click()
    await page.waitForFunction(
      () => !document.getElementById('qwen-mode').disabled,
    )
    console.log(await button.textContent(), performance.now() - t)
    assert(await page.evaluate(() => !!localWorker))
    const times = []
    for (const msg of [
      'תוסיף לי חלב 3% ולחם',
      'תוסיף לי שתי חבילות אורז',
      'תקנה לנו טלוויזיה ומסך מחשב',
    ]) {
      const start = performance.now()
      await page.evaluate(async (t) => {
        document.getElementById('txt').value = t
        await sendMsg()
      }, msg)
      times.push(performance.now() - start)
    }
    await page.reload()
    const lists = await page.evaluate(() =>
      ['food', 'general'].map((k) => readList(k).rows.map((it) => it.name)),
    )
    console.log({ lists, times, external, errors })
    assert.deepEqual(lists, [
      ['חלב 3%', 'לחם', 'אורז'],
      ['טלוויזיה', 'מסך מחשב'],
    ])
    assert.deepEqual(errors, [])
    assert.deepEqual(external, [])
    await context.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
