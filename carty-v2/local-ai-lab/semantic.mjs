export async function semanticClassifier(extract, examples, index) {
  const entries = Object.entries(examples).flatMap(([label, values]) =>
    values.map((text) => ({ label, text })),
  )
  async function embed(text) {
    const words = text.toLowerCase().split(/\s+/)
    const normalized = []
    for (let i = 0; i < words.length; ) {
      let end = Math.min(words.length, i + 9)
      while (end > i) {
        const key = words.slice(i, end).join(' ')
        if (index.has(key) || index.has(key.replace(/^ו/, ''))) break
        end--
      }
      if (end === i) normalized.push(words[i++])
      else {
        normalized.push('מוצר')
        i = end
      }
    }
    const output = await extract('query: ' + normalized.join(' '), {
      pooling: 'mean',
      normalize: true,
    })
    return output.data
  }
  for (const entry of entries) entry.vector = await embed(entry.text)
  return async (text) => {
    const vector = await embed(text)
    const scores = { add: -1, skip: -1 }
    for (const { label, vector: v } of entries) {
      let dot = 0
      for (let i = 0; i < v.length; i++) dot += v[i] * vector[i]
      scores[label] = Math.max(dot, scores[label])
    }
    return scores
  }
}
