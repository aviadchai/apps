import fs from 'node:fs'
import { pipeline, env } from '@huggingface/transformers'
import { createIndex, propose, infer } from './hybrid.mjs'
const read = (f) => JSON.parse(fs.readFileSync(f))
const index = createIndex(read('catalog.json'), read('wikidata.json'))
const useE5 = process.argv[2] === 'e5'
const real = useE5 ? Infinity : Number(process.argv[2] || 0)
env.allowRemoteModels = false
const { semanticClassifier } = await import('./semantic.mjs')
const encoder =
  useE5 &&
  (await pipeline('feature-extraction', './runtime/e5', {
    dtype: 'q8',
    device: 'cpu',
    session_options: { intraOpNumThreads: 2 },
  }))
const classify =
  encoder && (await semanticClassifier(encoder, read('examples.json'), index))
const gen =
  real &&
  !useE5 &&
  (await pipeline('text-generation', './runtime/qwen', {
    dtype: 'q4',
    device: 'cpu',
    session_options: { intraOpNumThreads: 4 },
  }))
const bank = [
  'חלב',
  'לחם',
  'עגבניות',
  'ביצים',
  'אורז',
  'חלב תנובה 3%',
  'מחשב נייד',
  'מכונת כביסה בוש',
  'פאזל',
  'מקרר',
  'חולצה מידה L',
  'פסטה',
  'מלפפונים',
  'אייפון 16 פרו',
  'נעלי ריצה מידה 42',
  'שמן זית',
  'חלב 1%',
  'Samsung Galaxy S24',
  'אוזניות סוני',
  'עגבניות שרי',
]
const cats = [
  'חלב וביצים',
  'מאפייה',
  'ירקות ופירות',
  'חלב וביצים',
  'שימורים ויבשים',
  'חלב וביצים',
  'מחשבים ואלקטרוניקה',
  'מכשירי חשמל לבית',
  'צעצועים ומשחקים',
  'מכשירי חשמל לבית',
  'ביגוד והנעלה',
  'שימורים ויבשים',
  'ירקות ופירות',
  'מחשבים ואלקטרוניקה',
  'ביגוד והנעלה',
  'שימורים ויבשים',
  'חלב וביצים',
  'מחשבים ואלקטרוניקה',
  'מחשבים ואלקטרוניקה',
  'ירקות ופירות',
]
function* teacher(seed, target, blind) {
  const pick = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n
  let words = 0
  while (words < target) {
    const expected = [],
      parts = []
    const n = 1 + pick(9)
    for (let i = 0; i < n; i++) {
      let j
      do j = pick(bank.length)
      while (expected.some((x) => x.name === bank[j]))
      const qty = [null, '2', 'שלוש', 'שתי חבילות', '1.5 קילו'][pick(5)]
      expected.push({ name: bank[j], category: cats[j], qty })
      parts.push([qty, bank[j]].filter(Boolean).join(' '))
    }
    const negative = pick(6) === 0
    let input =
      (negative
        ? 'אל תוסיף '
        : blind
          ? 'לקראת שבת נצטרך '
          : ['אני רוצה לקנות ', 'תוסיף לי ', 'בבקשה תביא ', ''][pick(4)]) +
      parts.join(' ')
    if (pick(3) === 0)
      input = input
        .replace(/ביצים/g, 'בייצים')
        .replace(/עגבניות(?! שרי)/g, 'עגבניוט')
    words += input.split(/\s+/).length
    yield { input, expected: negative ? [] : expected, words }
  }
}
for (const [seed, size, blind] of process.argv[3] === 'full'
  ? [[101, 100000, true]]
  : [
      [85, 10000, false],
      [101, 100000, true],
    ]) {
  let requests = 0,
    words = 0,
    expected = 0,
    names = 0,
    categories = 0,
    qty = 0,
    actions = 0,
    extra = 0,
    calls = 0,
    ms = 0,
    failures = []
  for (const row of teacher(seed, size, blind)) {
    const { input, expected: gold } = row
    if (real && calls >= real) break
    words = row.words
    const start = performance.now()
    const result = await propose(input, index, async (s) => {
      calls++
      if (useE5) {
        const { add, skip } = await classify(s)
        return add > skip ? 'A' : 'B'
      }
      return real ? infer(gen, s) : 'A'
    })
    ms += performance.now() - start
    requests++
    if (real && !useE5 && requests % 250 === 0)
      fs.writeFileSync(
        'runtime/progress.json',
        JSON.stringify({ requests, words, calls, ms, actions }),
      )
    expected += gold.length
    actions += Number(result.action === (gold.length ? 'add' : 'clarify'))
    let fail = false
    for (const g of gold) {
      const x = result.items.find((x) => x.name === g.name)
      if (x) names++
      if (x?.category === g.category) categories++
      if (x?.qty === g.qty) qty++
      else fail = true
    }
    extra += result.items.filter(
      (x) => !gold.some((g) => g.name === x.name),
    ).length
    if (fail && failures.length < 3) failures.push(input)
  }
  console.log(
    JSON.stringify({
      useE5,
      real: !!real,
      blind,
      words,
      requests,
      calls,
      expected,
      names,
      categories,
      qty,
      actions,
      extra,
      ms,
      peakKiB: process.resourceUsage().maxRSS,
      failures,
    }),
  )
}
if (gen) await gen.dispose()

if (encoder) await encoder.dispose()
