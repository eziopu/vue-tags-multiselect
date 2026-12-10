// 組程式碼字串用的小工具：CodeBlock 只吃字串，頁面用這些函式把設定組成使用者實際會寫的程式碼

// em() 包起來的片段在 CodeBlock 會加上 .code-block__em，用來指出這段示範的重點。
// 標記用私有區字元，不會出現在真正的程式碼裡
const EM_START = ''
const EM_END = ''

/** 標記要強調的片段 */
export const em = (text) => `${EM_START}${text}${EM_END}`

/**
 * 拿掉強調標記，回傳乾淨的程式碼與強調範圍
 * @param {string} source
 * @return {{ code: string, marks: { start: number, end: number }[] }}
 */
export function parseMarks(source) {
  let code = ''
  const marks = []
  const starts = []
  for (const part of source.split(/([])/)) {
    if (part === EM_START) {
      starts.push(code.length)
    } else if (part === EM_END) {
      const start = starts.pop()
      if (start !== undefined && start < code.length) marks.push({ start, end: code.length })
    } else {
      code += part
    }
  }
  return { code, marks }
}

/** 每一行（空行除外）前面加上 level 層縮排（一層兩個空白） */
export const indent = (text, level = 1) =>
  text
    .split('\n')
    .map((line) => (line ? '  '.repeat(level) + line : line))
    .join('\n')

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

const toKey = (key) => (IDENTIFIER.test(key) ? key : toString(key, 'single'))

/**
 * 字串寫成 JS 字面值
 * @param {string} text
 * @param {'auto' | 'single'} quote - auto：有單引號、沒有雙引號時改用雙引號；single：一律單引號（放進模板的雙引號屬性時用）
 */
function toString(text, quote) {
  if (quote === 'auto' && text.includes("'") && !text.includes('"')) return `"${text}"`
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

function toInline(value, quote) {
  if (Array.isArray(value)) return `[${value.map((item) => toInline(item, quote)).join(', ')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 0) return '{}'
    return `{ ${entries.map(([key, item]) => `${toKey(key)}: ${toInline(item, quote)}`).join(', ')} }`
  }
  if (typeof value === 'string') return toString(value, quote)
  return String(value)
}

/**
 * 資料寫成 JS 字面值（像手寫的程式碼，不是 JSON）：放得下一行就寫一行，否則每個項目一行
 * @param {unknown} value
 * @param {{ level?: number, width?: number, quote?: 'auto' | 'single' }} options - level：所在的縮排層數
 * @return {string}
 */
export function toJs(value, { level = 0, width = 72, quote = 'auto' } = {}) {
  const inline = toInline(value, quote)
  if (value === null || typeof value !== 'object' || level * 2 + inline.length <= width) {
    return inline
  }
  const pad = '  '.repeat(level)
  const inner = '  '.repeat(level + 1)
  const child = (item) => toJs(item, { level: level + 1, width, quote })
  if (Array.isArray(value)) {
    return `[\n${value.map((item) => inner + child(item)).join(',\n')}\n${pad}]`
  }
  const entries = Object.entries(value).map(([key, item]) => `${inner}${toKey(key)}: ${child(item)}`)
  return `{\n${entries.join(',\n')}\n${pad}}`
}

/**
 * 輸出結果（v-model 等）寫成 JS 字面值：最外層的陣列／物件一律每個項目一行，項目本身不拆行（太長由畫面自動換行）。
 * 項目增減或變長時排版不會在「一行」與「多行」之間跳動，一個 tag 一行也好對照畫面
 * @param {unknown} value
 * @return {string}
 */
export function toJsLines(value) {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return `[\n${value.map((item) => `  ${toInline(item, 'auto')}`).join(',\n')}\n]`
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 0) return '{}'
    return `{\n${entries.map(([key, item]) => `  ${toKey(key)}: ${toInline(item, 'auto')}`).join(',\n')}\n}`
  }
  return toJs(value)
}

/** 放進雙引號屬性值的文字 */
export const escapeAttribute = (text) => String(text).replace(/"/g, '&quot;')
