import fs from 'node:fs'
import { pipeline, env } from '@huggingface/transformers'
import { createIndex, propose } from './hybrid.mjs'
import { semanticClassifier } from './semantic.mjs'
import { CATS } from './engine.mjs'
const read = (p) => JSON.parse(fs.readFileSync(p))
const catalog = read('catalog.json')
const index = createIndex(catalog, read('wikidata.json'))
const aliases = new Set([
  'iPhone 16 Pro',
  'גלקסי S24',
  'סמסונג גלקסי S24',
  'חלב 3 אחוז',
  'קוטג 5%',
])
const bank = Object.entries(catalog).flatMap(([category, names]) =>
  names
    .filter((n) => !aliases.has(n))
    .map((name) => ({
      name,
      category,
      list: CATS.food.includes(category) ? 'food' : 'general',
    })),
)
const positives = [
  'בבקשה תביא לי',
  'אני צריכה מהסופר',
  'הייתי רוצה לקנות',
  'תוסיף גם',
  'תזכור להביא לנו',
  'אנחנו צריכים לקראת שבת',
  'תקנה בבקשה',
  'לרשימה',
  'נגמר לנו',
  'מחר נצטרך',
  'אשמח אם תוסיף',
  'מחר בבוקר צריך',
  'תוסיפי גם',
  'חסרים לנו בבית',
  'תביא לי היום',
  'אנחנו רוצים לקנות',
  'רציתי לבקש ממך להביא',
  'בדרך חזרה תקנה',
  'תרשום לנו',
  'אם תוכל תביא בבקשה',
  '',
]
const negatives = [
  'לא לקנות',
  'כבר יש לנו',
  'האם יש לנו',
  'איפה אפשר להשיג',
  'בלי',
  'למה קנינו',
  'צריך לוותר על',
  'מה המחיר של',
  'תוריד מהרשימה',
  'מישהו ראה את',
  'גם אתמול קנינו',
  'נראה לי שנשאר מספיק',
  'אל תוסיפי עכשיו',
  'אולי נשקול אחר כך',
  'יש בבית',
]
const noise = new Map([
  ['ביצים', 'בייצים'],
  ['עגבניות', 'עגבניוט'],
  ['לחם', 'לחמ'],
  ['מלפפונים', 'מלוופונים'],
  ['מספריים', 'מיספריים'],
])
let state = Number(process.argv[2] || 122603)
const rand = () => {
  state ^= state << 13
  state ^= state >>> 17
  state ^= state << 5
  return (state >>> 0) / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
function generate() {
  const out = []
  let words = 0
  while (words < 100000) {
    const add = rand() < 0.7
    const count = 1 + Math.floor(rand() * (add ? 10 : 3))
    const expected = [],
      parts = []
    for (let j = 0; j < count; j++) {
      let product
      do product = pick(bank)
      while (expected.some((e) => e.name === product.name))
      const qty = pick([
        null,
        null,
        null,
        '2',
        '3',
        'שתי יחידות',
        'שלוש',
        '4',
        'שני',
      ])
      expected.push({ ...product, qty })
      const name =
        noise.has(product.name) && rand() < 0.6
          ? noise.get(product.name)
          : product.name
      parts.push([qty, name].filter(Boolean).join(' '))
    }
    const msg = (
      pick(add ? positives : negatives) +
      ' ' +
      parts.join(pick([' ', ' ', ' ', ' ו', ', ']))
    ).trim()
    words += msg.split(/\s+/).length
    out.push({ msg, expected: add ? expected : [] })
  }
  return { words, out }
}
const { words, out } = generate()
env.allowRemoteModels = false
const encoder = await pipeline('feature-extraction', './runtime/e5', {
  dtype: 'q8',
  device: 'cpu',
  session_options: { intraOpNumThreads: 2 },
})
const classify = await semanticClassifier(encoder, read('examples.json'), index)
const result = {
  words,
  requests: out.length,
  bank: bank.length,
  departments: Object.keys(catalog).length,
  rawIntent: 0,
  actions: 0,
  exact: 0,
  total: 0,
  recognized: 0,
  category: 0,
  qty: 0,
  list: 0,
  falseAdds: 0,
  negative: 0,
  extra: 0,
}
const seen = new Set(),
  failures = []
const t = performance.now()
for (const { msg, expected } of out) {
  const { add, skip } = await classify(msg)
  const proposal = await propose(msg, index, () => (add > skip ? 'A' : 'B'))
  const got = proposal.items
  result.rawIntent += Number(add > skip === !!expected.length)
  result.actions += Number(!!got.length === !!expected.length)
  result.negative += Number(!expected.length)
  result.falseAdds += Number(!expected.length && got.length > 0)
  result.total += expected.length
  result.extra += got.filter(
    (g) => !expected.some((e) => e.name === g.name),
  ).length
  let ok = got.length === expected.length
  for (const e of expected) {
    seen.add(e.name)
    const item = got.find((x) => x.name === e.name)
    if (item) result.recognized++
    if (item?.category === e.category) result.category++
    if (item?.qty === e.qty) result.qty++
    if (item?.list === e.list) result.list++
    if (
      !item ||
      item.category !== e.category ||
      item.qty !== e.qty ||
      item.list !== e.list
    )
      ok = false
  }
  if (ok) result.exact++
  else if (failures.length < 50) failures.push({ msg, expected, got })
}
console.log(
  JSON.stringify({
    ...result,
    distinct: seen.size,
    ms: performance.now() - t,
    peakKiB: process.resourceUsage().maxRSS,
  }),
)
fs.writeFileSync('runtime/errors.json', JSON.stringify(failures, null, 2))
await encoder.dispose()
