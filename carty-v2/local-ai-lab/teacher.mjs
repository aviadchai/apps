import fs from 'node:fs'
import { env, pipeline } from '@huggingface/transformers'
import { createIndex, propose } from './hybrid.mjs'
import { semanticClassifier } from './semantic.mjs'
const read = (name) => JSON.parse(fs.readFileSync(name))
env.allowRemoteModels = false
const index = createIndex(read('catalog.json'), read('wikidata.json'))
const model = await pipeline('feature-extraction', './runtime/e5', {
  dtype: 'q8',
  device: 'cpu',
  session_options: { intraOpNumThreads: 2 },
})
const examples = read('examples.json')
if (process.argv.includes('--replay')) {
  examples.add.splice(16, 2)
  examples.skip.splice(19, 2)
}
const training = [
  ['תוסיף לי שתי חבילות לחם', true],
  ['אני צריך 3 עגבניות', true],
  ['קפה או תה', false],
  ['מחק את הלחם', false],
  ['לא להוסיף אורז', false],
  ['יש לנו בבית חמאה', false],
  ['אפשר בבקשה להביא גבינה', true],
  ['1.5 קילו תפוחים שתי חבילות אורז שלוש פיתות', true],
  ['חצי קילו תפוחים שלוש חלות', true],
  ['אם אפשר תביא לי מים', true],
  ['כבר קנינו לחם', false],
  ['ויתרתי על הקפה', false],
  ['מחק אורז', false],
  ['שכחתי לבקש שתוסיף חלב', true],
]
const tests = [
  ['אשמח שתוסיף שתי חבילות קמח ומלפפונים', ['קמח', 'מלפפונים']],
  ['הייתי רוצה שתביא לי מגבים לרכב ומצבר', ['מגבים לרכב', 'מצבר']],
  ['אנחנו צריכים ארון בגדים ושולחן אוכל', ['ארון בגדים', 'שולחן אוכל']],
  ['תזכור להביא מברג ברגים ומקדחה', ['מברג', 'ברגים', 'מקדחה']],
  ['לקראת סוף השבוע חסרים לנו בננות וגזר', ['בננות', 'גזר']],
  ['תוסיף לפעם הבאה סבון ידיים', ['סבון ידיים']],
  ['נגמר לנו השמן זית', ['שמן זית']],
  ['תוכל בבקשה להוסיף יוגורט 3% וחלה', ['יוגורט 3%', 'חלה']],
  ['חצי קילו סוכר ובקבוק שמן זית', ['סוכר', 'שמן זית']],
  ['צריך שיהיו לנו בבית 2 מחברות', ['מחברות']],
  ['אני רוצה כיסא גינה ומזרן יוגה', ['כיסא גינה', 'מזרן יוגה']],
  ['תוסיף לי נייר טואלט ומגבות נייר', ['נייר טואלט', 'מגבות נייר']],
  ['נא להוסיף לגו ומכונית צעצוע', ['לגו', 'מכונית צעצוע']],
  ['תביא מהסופר קוטג׳ 5% וביצים', ['קוטג׳ 5%', 'ביצים']],
  ['תקנה לנו טלוויזיה ומסך מחשב', ['טלוויזיה', 'מסך מחשב']],
  ['הוסף בבקשה אוזניות בלוטות וכבל USB', ['אוזניות בלוטות', 'כבל USB']],
  ['תוסיף שני בקבוקי מים מינרליים', ['מים מינרליים']],
  ['שקית סוכר קילו קמח ובקבוק חלב', ['סוכר', 'קמח', 'חלב']],
  ['לא צריך כבר מיקרוגל', []],
  ['האם נשאר אבוקדו', []],
  ['תוריד פיתות', []],
  ['יש כבר טלוויזיה בבית', []],
  ['קנינו כבר שמנת', []],
  ['למה יש בננות ברשימה', []],
  ['לוותר על גבינה לבנה', []],
  ['עדיף לקנות קפה או תה', []],
  ['אפשר לוותר על המקרר', []],
  ['תוסיף חלב אבל בלי לחם', []],
  ['יש לנו מספיק קמח', []],
  ['מה עדיף פיתה או חלה', []],
  ['אל תוסיף את הברגים', []],
  ['נגמר הקפה?', []],
  ['במקום לחם תביא ביצים', []],
  ['תוסיף 0 ביצים', []],
  ['תוסיף לי מוצרשאינומוכר', []],
  ['תוסיף מלפפונים וגם מוצרלאידוע', []],
]
let classify = await semanticClassifier(model, examples, index)
const mistakes = []
for (const [input, add] of training) {
  const score = await classify(input)
  if (score.add > score.skip !== add) mistakes.push([input, add])
}
for (const [input, add] of mistakes) examples[add ? 'add' : 'skip'].push(input)
classify = await semanticClassifier(model, examples, index)
let remaining = 0
for (const [input, add] of training) {
  const score = await classify(input)
  remaining += Number(score.add > score.skip !== add)
}
console.log({ mistakes, remaining })
if (process.argv.includes('--candidate'))
  fs.writeFileSync('runtime/candidate.json', JSON.stringify(examples, null, 1))
else classify = await semanticClassifier(model, read('examples.json'), index)
let tp = 0,
  fp = 0,
  fn = 0,
  tn = 0,
  exact = 0,
  raw = 0,
  extra = 0
for (const [input, expected] of tests) {
  const { add, skip } = await classify(input)
  const result = await propose(input, index, () => (add > skip ? 'A' : 'B'))
  const got = result.items.map((i) => i.name)
  if (expected.length) got.length ? tp++ : fn++
  else got.length ? fp++ : tn++
  raw += Number(add > skip === !!expected.length)
  extra += got.filter((n) => !expected.includes(n)).length
  if (JSON.stringify(got) === JSON.stringify(expected)) exact++
  else console.log({ input, expected, got })
}
console.log({ n: tests.length, tp, fp, fn, tn, exact, raw, extra })
await model.dispose()
