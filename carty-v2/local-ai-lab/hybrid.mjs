import { CATS } from './engine.mjs'
const norm = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u0591-\u05c7]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
const quantity =
  /^(?:(?:\d+(?:\.\d+)?|שני|שתי|שלושה|שלוש|חצי|רבע)(?: (?:קילו|גרם|ק"ג|ליטר|שקיות|חבילות|יחידות|בקבוקי|בקבוקים|קופסאות|מארזים|פחיות))?|קילו|ליטר|בקבוק|שקית|חבילה|מארז|קופסה)$/
const filler = new Set(
  'תוסיף תוסיפי הוסף הוסיפי להוסיף לקנות תביא תביאי להביא תקנה אני רוצה צריך צריכה שנקנה שיהיה בבית בבקשה מחר היום גם וגם לי לנו את של לסופר לרשימה אם אפשר מהסופר לקראת שבת חסר חסרה עוד ו אז נצטרך מה לקנייה לקניות חסרים הייתי רוצים שתביא תזכור לשבת סוף השבוע נגמר אנחנו צריכים שיהיו מהבית בשביל לסוף לקראת תוסיפו אשמח שתוסיף תוכל תביאו יש כבר קנינו אפשר לוותר על מספיק נא לפעם הבאה אתה אתכם בסופר תרשום תרשמי תכתוב תכתבי בבוקר בצהריים בערב היום למחר השבוע לסוף השבוע שכחתי לבקש רציתי ממך בדרך חזרה כשתגיע כשתגיעי תחזור תחזרי מהחנות מהשוק'.split(
    ' ',
  ),
)
// Restrict automatic suggestions to one unambiguous edit of a known Hebrew word.
function singleEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length > b.length) return singleEdit(b, a)
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length === b.length) {
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2))
    )
  }
  return a.slice(i) === b.slice(i + 1)
}
const fixCache = new WeakMap()
function correction(word, index) {
  if (!/^[א-ת]{5,20}$/.test(word) || filler.has(word) || quantity.test(word))
    return
  if (!fixCache.has(index))
    fixCache.set(
      index,
      [...index].filter(([key, v]) => v.explicit && /^[א-ת]{4,}$/.test(key)),
    )
  let match
  for (const [key, value] of fixCache.get(index)) {
    if (!singleEdit(word, key)) continue
    if (match) return
    match = value
  }
  return match
}
const fixes = {
  חלוו: 'חלב',
  חלו: 'חלב',
  לחמ: 'לחם',
  עגבניוט: 'עגבניות',
  בייצים: 'ביצים',
  איפון: 'אייפון',
  ציפר: 'צ׳יפס',
  מיספריים: 'מספריים',
  מלוופונים: 'מלפפונים',
}
export function createIndex(base, external) {
  const index = new Map(),
    blocked = new Set()
  function insert(label, name, category, explicit = false) {
    const key = norm(label)
    if (
      !key ||
      blocked.has(key) ||
      filler.has(key) ||
      /^\d+$/.test(key) ||
      /[<>&{}]/.test(label + name)
    )
      return
    const list = CATS.food.includes(category) ? 'food' : 'general'
    if (!CATS[list].includes(category)) return
    if (index.has(key)) {
      if (
        !explicit &&
        index.get(key).category !== category &&
        !index.get(key).explicit
      ) {
        index.delete(key)
        blocked.add(key)
      }
      return
    }
    index.set(key, { name, category, list, explicit })
  }
  for (const [cat, labels] of Object.entries(base))
    for (const label of labels) insert(label, label, cat, true)
  for (const [he, en, cat] of external) {
    insert(he, he, cat)
    insert(en, he, cat)
  }
  for (const [alias, key] of [
    ['נייר הסופג', 'נייר סופג'],
    ['ופלים', 'וופלים'],
    ['בולגרית', 'גבינה בולגרית'],
    ['iphone 16 pro', 'אייפון 16 פרו'],
    ['גלקסי s24', 'samsung galaxy s24'],
    ['סמסונג גלקסי s24', 'samsung galaxy s24'],
    ['חלב 3 אחוז', 'חלב 3%'],
    ['קוטג 5%', 'קוטג׳ 5%'],
  ]) {
    if (index.has(key)) index.set(alias, index.get(key))
  }
  return index
}
// Accept only source-backed, category-specific modifiers, never a generated SKU.
function attribute(category, base, tail) {
  const fragment = tail.join(' ')
  if (category === 'חלב וביצים' && !base.includes('%')) {
    const m = fragment.match(
      /^(?:(תנובה|טרה|שטראוס|גד|יטבתה) )?(\d{1,2}(?:\.\d+)?)\s*(%|אחוז(?:ים)?)(?= |$)/,
    )
    if (m && Number(m[2]) <= 60)
      return [m[0], (m[1] ? m[1] + ' ' : '') + m[2] + '%']
  }
  if (category === 'ביגוד והנעלה' && !base.includes('מידה')) {
    const m = fragment.match(
      /^מידה (?:[1-9]\d?|xxs|xs|s|m|l|xl|xxl|xxxl)(?= |$)/,
    )
    if (m) return [m[0], m[0].toUpperCase()]
  }
  if (['מחשבים ואלקטרוניקה', 'מכשירי חשמל לבית'].includes(category)) {
    const m = fragment.match(
      /^(?:(?:בוש|סימנס|סוני|דל|לנובו|סמסונג|bosch|siemens|samsung|apple|sony|lg|dell|lenovo|asus|hp)(?: [a-z]{1,6}\d[a-z\d-]{0,15})?|(?:64|128|256|512|1024) ?(?:gb|גיגה)|(?:1|2|4) ?(?:tb|טרה)|\d{2} אינץ)(?= |$)/,
    )
    if (m) return [m[0], m[0].replace(/\b(gb|tb)\b/g, (x) => x.toUpperCase())]
  }
  return null
}
export function scan(input, index) {
  const tokens = norm(input)
      .replace(/[,;!?]/g, ' ')
      .replace(/\.$/, '')
      .split(/\s+/),
    items = [],
    unknown = [],
    corrections = []
  let qty = null
  for (let i = 0; i < tokens.length; ) {
    let hit = false
    for (let j = Math.min(tokens.length, i + 9); j > i; j--) {
      const raw = tokens.slice(i, j).join(' '),
        key = index.has(raw) ? raw : raw.replace(/^ו/, '')
      const candidate =
        index.get(key) ||
        index.get(fixes[key]) ||
        (key.startsWith('ה') && index.get(key.slice(1))?.explicit
          ? index.get(key.slice(1))
          : null)
      if (!candidate) continue
      if (fixes[key] && !index.has(key)) corrections.push(candidate.name)
      const { name, list, category } = candidate
      const startsProduct = tokens
        .slice(j, j + 9)
        .some((_, k) => index.has(tokens.slice(j, j + k + 1).join(' ')))
      const suffix = startsProduct
        ? null
        : attribute(category, name, tokens.slice(j, j + 4))
      if (suffix) j += suffix[0].split(' ').length
      items.push({
        name: suffix ? name + ' ' + suffix[1] : name,
        list,
        category,
        qty,
        source: tokens.slice(i, j).join(' '),
      })
      qty = null
      i = j
      hit = true
      break
    }
    if (hit) continue
    const word = tokens[i++].replace(
      /^ו(?=\d|בקבוק|קילו|חצי|שקית|שתי|שני|חבילה|שלוש)/,
      '',
    )
    if (
      /^0+(?:\.0+)?$/.test(word) ||
      (/^\d/.test(word) && Number.parseFloat(word) > 10000)
    ) {
      unknown.push(word)
      continue
    }
    const nextProduct = tokens
      .slice(i, i + 9)
      .some((_, k) => index.has(tokens.slice(i, i + k + 1).join(' ')))
    if (!qty && !nextProduct && quantity.test(word + ' ' + tokens[i])) {
      qty = word + ' ' + tokens[i++]
      continue
    }
    if (!qty && quantity.test(word)) {
      qty = word
      continue
    }
    if (word && !filler.has(word)) {
      const fix = correction(word, index)
      if (!fix) unknown.push(word)
      else {
        corrections.push(fix.name)
        items.push({
          name: fix.name,
          category: fix.category,
          list: fix.list,
          qty,
          source: word,
        })
        qty = null
      }
    }
  }
  if (qty) unknown.push(qty)
  return { items, unknown, corrections }
}
export function intentPrompt(input) {
  return [
    {
      role: 'system',
      content:
        'Classify Hebrew shopping message. Reply with one letter. A = add requested products or shopping list. B = question, negation, edit or other. Examples: חלב ולחם => A. אני צריך אורז => A. מה מחיר החלב => B. לא צריך לחם => B.',
    },
    { role: 'user', content: input },
  ]
}
export async function infer(gen, input) {
  const prompt = gen.tokenizer.apply_chat_template(intentPrompt(input), {
    tokenize: false,
    add_generation_prompt: true,
    enable_thinking: false,
  })
  const [out] = await gen(prompt, {
    max_new_tokens: 1,
    do_sample: false,
    return_full_text: false,
  })
  return out.generated_text.trim()
}
export async function propose(input, index, predict) {
  const stop = {
    action: 'clarify',
    items: [],
    question: 'לא בוצע שינוי. אפשר לנסח מחדש עם שמות המוצרים והכמויות?',
  }
  if (typeof input !== 'string' || input.length > 900) return stop
  const budget = input.match(
    /\s+(?:עד|בתקציב|תקציב)(?: של)?\s+(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?\s*(?:₪|שקל(?:ים)?)?$/,
  )
  if (budget) input = input.slice(0, budget.index)
  input = input.replace(/[,;!]/g, ' ').replace(/\s+/g, ' ').trim()
  if (
    /[<>?₪]|(?:^|\s)(?:אל|לא|בלי|במקום|רק|כבר|קנינו|לוותר|יש|מספיק|או|כמה|מה|האם|למה|מחק(?!\s+לבן(?:\s|$))|תסיר|שילמתי|תקציב)(?:\s|$)/.test(
      input,
    )
  )
    return stop
  const result = scan(input, index)
  if (
    result.items.some((it) => it.name.length > 100) ||
    result.unknown.length ||
    !result.items.length ||
    result.items.length > 40
  )
    return stop
  if (new Set(result.items.map((x) => x.name)).size !== result.items.length)
    return stop
  if (budget) {
    const value = Number(budget[1].replaceAll(',', '') + (budget[2] || ''))
    if (
      value <= 0 ||
      value > 10000000 ||
      result.items.length !== 1 ||
      result.items[0].list !== 'general'
    )
      return stop
    result.items[0].budget = value
  }
  const decision = await predict(input)
  if (decision !== 'A') return stop
  return { action: 'add', ...result, requiresReview: true }
}
