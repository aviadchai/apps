import { chromium } from 'playwright'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve('..')
const server = http.createServer((req, res) => {
  const f = path.resolve(
    root,
    '.' + new URL(req.url, 'http://localhost').pathname,
  )
  if (
    !f.startsWith(root + path.sep) ||
    !fs.statSync(f, { throwIfNoEntry: false })?.isFile()
  )
    return res.writeHead(404).end()
  res.setHeader(
    'Content-Type',
    {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.mjs': 'text/javascript',
      '.wasm': 'application/wasm',
      '.json': 'application/json',
    }[path.extname(f)] || 'application/octet-stream',
  )
  res.setHeader('Content-Length', fs.statSync(f).size)
  fs.createReadStream(f).pipe(res)
})
server.listen(0, '127.0.0.1')
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.on('pageerror', (e) => console.log(e.message.slice(0, 200)))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150))
  })
  await page.route('**/*', (r) =>
    r.request().url().startsWith('http://127.0.0.1:')
      ? r.continue()
      : r.abort(),
  )
  if (process.argv[2] === 'app') {
    const { default: assert } = await import('node:assert/strict')
    await page.goto(
      'http://127.0.0.1:' +
        server.address().port +
        '/index.html?localAI=' +
        (process.argv[3] || 'e5'),
    )
    const dialogs = []
    let approve = true
    page.on('dialog', async (d) => {
      dialogs.push(d.message())
      await (approve ? d.accept() : d.dismiss())
    })
    await page.click('#qwen-mode')
    await page.waitForFunction(
      () => !document.querySelector('#qwen-mode').disabled,
    )
    console.log(await page.textContent('#qwen-mode'))
    assert(await page.evaluate(() => !!localWorker))
    async function send(text) {
      await page.evaluate(async (t) => {
        document.getElementById('txt').value = t
        await sendMsg()
      }, text)
      return page.evaluate(() =>
        items.map(({ name, qty, price, budget }) => ({
          name,
          qty,
          price,
          budget,
        })),
      )
    }
    let rows = await send('אני רוצה לקנות חלב לחם וביצים')
    console.log(rows, dialogs)
    assert.equal(rows.length, 3)
    assert.equal((await send('אל תוסיף אורז')).length, 3)
    approve = false
    assert.equal((await send('תוסיף לי אורז')).length, 3)
    approve = true
    rows = await send('תוסיף לי 2 חלב')
    console.log(rows)
    assert.equal(rows.length, 3)
    assert.equal(rows.find((x) => x.name === 'חלב').qty, '2')
    rows = await send('בעצם 4')
    assert.equal(rows.find((x) => x.name === 'חלב').qty, '4')
    rows = await send('תוסיף לי עגבניוט')
    assert(dialogs.includes('עגבניות'))
    assert.equal(rows.length, 4)
    console.log(
      'review, cancellation, negation, correction, update and context passed',
    )
    await page.evaluate(() => switchList('general'))
    assert.equal((await send('תוסיף מקרר בתקציב 2000'))[0].budget, 2000)
    rows = await send('עדכן מחיר בפועל מקרר ל 1800')
    assert.equal(rows[0].price, 1800)
    assert.equal((await send('שילמתי עליו 1750'))[0].price, 1750)
    assert.equal((await send('התקציב שלו 2100'))[0].budget, 2100)
    assert.equal(rows[0].budget, 2000)
    assert.equal((await send('תוסיף לי חלב 3% ומחשב נייד')).length, 2)
    assert.equal(
      await page.evaluate(() =>
        readList('food').rows.some((i) => i.name === 'חלב 3%'),
      ),
      true,
    )
    const count = await page.evaluate(()=>items.length)
    const withEraser=await send('תוסיף לי מחק לבן, מחברת וקלמר')
    assert.equal(withEraser.length,count+3)
    assert(withEraser.some(i=>i.name==='מחק לבן'))
    console.log('budget, price, eraser and cross-list routing passed')
  } else {
    await page.goto('http://127.0.0.1:' + server.address().port + '/index.html')
    console.log(
      await page.evaluate(async (device) => {
        const t = performance.now()
        const { createLocalEngine } = await import('./local-ai-lab/engine.mjs')
        const engine = await createLocalEngine(() => {}, device, 'qwen')
        const loaded = performance.now()
        const v = await engine.propose('אני רוצה לקנות חלב לחם וביצים')
        return {
          device,
          load: loaded - t,
          infer: performance.now() - loaded,
          v,
        }
      }, process.argv[2] || 'wasm'),
    )
  }
} finally {
  await browser.close()
  server.close()
}
