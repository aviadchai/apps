import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
const tests = [
  ['לחם מלא ביצים גודל L שמן קנולה', ['לחם מלא', 'ביצים גודל L', 'שמן קנולה']],
  ['תוסיף לי חלב טרה 2% וגבינה לבנה 9%', ['חלב טרה 2%', 'גבינה לבנה 9%']],
  ['אם אתה בסופר תביא בבקשה קפה שחור ועוגיות', ['קפה שחור', 'עוגיות']],
  ['תוסיפי לי 2 קילו תפוזים וחצי קילו לימונים', ['תפוזים', 'לימונים']],
  ['צריך כפכפים מידה 39 וגופייה מידה XL', ['כפכפים מידה 39', 'גופייה מידה XL']],
  ['תזכור לקנות שלוש שקיות זבל ונוזל כלים', ['שקיות זבל', 'נוזל כלים']],
  ['בבקשה להביא משקפי שחייה וקסדת אופניים', ['משקפי שחייה', 'קסדת אופניים']],
  ['רוצה לקנות מקלדת מכנית ועכבר אלחוטי', ['מקלדת מכנית', 'עכבר אלחוטי']],
  ['תוסיף מקלדת מכנית עד 350 ₪', ['מקלדת מכנית']],
  ['צריך מחבת וקרש חיתוך', ['מחבת', 'קרש חיתוך']],
  ['חסר לנו שקדים וחלב שקדים', ['שקדים', 'חלב שקדים']],
  ['תוסיף לי בייצים חלב וקמח מלא', ['ביצים', 'חלב', 'קמח מלא']],
  ['תרשום בסופר שני קילו מלפפונים ועגבניות שרי', ['מלפפונים', 'עגבניות שרי']],
  ['אני צריך סמסונג גלקסי A72 ומטען USB-C', ['סמסונג גלקסי A72', 'מטען USB-C']],
  ['תזכור להביא נוזל שמשות ומצלמת דרך', ['נוזל שמשות', 'מצלמת דרך']],
  ['אנחנו צריכים נעלי בית וגרביים לבנים', ['נעלי בית', 'גרביים לבנים']],
  ['בקבוק שמן קנולה חבילה פסטה פנה סודה', ['שמן קנולה', 'פסטה פנה', 'סודה']],
  ['מחר בבוקר תקנה לחמניות וגבינה צהובה', ['לחמניות', 'גבינה צהובה']],
  ['תוסיף לי מיספריים וקלמר', ['מספריים', 'קלמר']],
  ['נגמר לנו בבית נייר הסופג', ['נייר סופג']],
  ['תוסיפי בבקשה יוגורט 4.5% וחלב 1%', ['יוגורט 4.5%', 'חלב 1%']],
  [
    'לקראת שבת צריך גם פילה סלמון וקילו תפוחי אדמה',
    ['פילה סלמון', 'תפוחי אדמה'],
  ],
  ['תוסיף לי שני טעינים למחשב', ['מטענים למחשב']],
  [
    'לסופר קמח מלח סוכר קפה ביצים חלב עגבניות חלה חמאה שמן זית',
    [
      'קמח',
      'מלח',
      'סוכר',
      'קפה',
      'ביצים',
      'חלב',
      'עגבניות',
      'חלה',
      'חמאה',
      'שמן זית',
    ],
  ],
  ...[
    'אם יש לנו לחם בבית אין צורך להביא',
    'לא להוסיף יותר סוכר',
    'רק תבדוק אם יש בצל',
    'אנחנו כבר קנינו ביצים',
    'מה עוד חסר לנו לשבת',
    'אל תקנה לי מצבר',
    'כמה עולים משקפי שחייה',
    'תמחק את המקרר',
    'יש מספיק עגבניות ופלפלים',
    'קנינו הכל חוץ מחלב',
    'קפה או שוקו',
    'שני קילו גזר או קישואים',
    'לא בטוח שצריך שמפו',
    'תחזיר את המקלדת לחנות',
    'הוספנו אתמול נייר טואלט',
    'מה עשית עם החמאה',
    'לוותר הפעם על הפירות',
    'יש לנו בבית קמח',
    'נשאר חלב במקרר',
    'בבקשה בלי פטריות',
    'תוסיף לי משהו טעים',
    'תוסיף מגבת ב-200 וגם שולחן ב-700',
    'חלב 3% חלב 3%',
    'תוסיף לי אבגדהוזחט',
  ].map((t) => [t, []]),
]
const server = spawn('python', ['serve.py', '--no-browser'])
let browser
try {
  const [url] = await once(server.stdout, 'data')
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ serviceWorkers: 'block' })
  await page.goto(String(url).trim())
  for (const mode of ['e5', 'qwen']) {
    const rows = await page.evaluate(
      async ({ mode, tests }) => {
        const { createLocalEngine } = await import('./local-ai-lab/engine.mjs')
        const engine = await createLocalEngine(
          () => {},
          mode === 'qwen' ? 'webgpu' : 'wasm',
          mode,
        )
        const out = []
        for (const [text, expected] of tests) {
          const t = performance.now()
          const p = await engine.propose(text)
          out.push({
            text,
            expected,
            items: p.items,
            ms: performance.now() - t,
          })
        }
        await engine.dispose()
        return out
      },
      { mode, tests },
    )
    fs.writeFileSync(
      'runtime/' + mode + '-holdout.json',
      JSON.stringify(rows, null, 2),
    )
    let exact = 0,
      extra = 0,
      got = 0,
      total = 0,
      falseAdds = 0
    for (const { text, expected, items } of rows) {
      const names = items.map((x) => x.name)
      total += expected.length
      got += expected.filter((n) => names.includes(n)).length
      extra += names.filter((n) => !expected.includes(n)).length
      falseAdds += Number(!expected.length && names.length > 0)
      if (JSON.stringify(expected) === JSON.stringify(names)) exact++
      else console.log(mode, text, names)
    }
    console.log({ mode, n: rows.length, exact, extra, got, total, falseAdds })
  }
} finally {
  await browser?.close()
  server.kill()
}
