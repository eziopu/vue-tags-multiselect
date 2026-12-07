// One reading of the tags as query parameters (the component leaves the meaning to your app):
// tags with the same key match any of their values, different keys must all match,
// "!=" excludes a value, and text typed into the input (key null) is a full-text search.
const KEYS = ['status', 'priority', 'assignee']

// tags → { status: ['open', 'closed'], priority_not: ['P1'], q: ['login'] }
export function toQuery(tags) {
  const query = {}
  for (const { key, operator, value } of tags) {
    const name = key == null ? 'q' : operator === '!=' ? `${key}_not` : key
    query[name] = [...(query[name] ?? []), value]
  }
  return query
}

// a query (vue-router's route.query, or the object above) → tags; other parameters are ignored
export function fromQuery(query) {
  return Object.entries(query).flatMap(([name, values]) => {
    const key = name === 'q' ? null : name.replace(/_not$/, '')
    if (key != null && !KEYS.includes(key)) return []
    const operator = name.endsWith('_not') ? '!=' : '='
    return [values].flat().map((value) => ({ key, operator, value }))
  })
}

export const isFilterParam = (name) => name === 'q' || KEYS.includes(name.replace(/_not$/, ''))
