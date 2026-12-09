// Shiki 的細粒度寫法：只載入用到的語言與主題，用 JavaScript 正規表示式引擎（不需要 WASM），建好後可同步上色。
// 這個檔案由 CodeBlock 動態載入，不進首頁的打包檔
import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import html from 'shiki/langs/html.mjs'
import vueHtml from 'shiki/langs/vue-html.mjs'
import javascript from 'shiki/langs/javascript.mjs'
import shellscript from 'shiki/langs/shellscript.mjs'
import oneDarkPro from 'shiki/themes/one-dark-pro.mjs'

const THEME = 'one-dark-pro'

const highlighter = createHighlighterCoreSync({
  themes: [oneDarkPro],
  langs: [html, vueHtml, javascript, shellscript],
  engine: createJavaScriptRegexEngine()
})

/**
 * 程式碼轉成上色後的 HTML（`<pre class="shiki">`）
 * @param {string} code
 * @param {string} lang - vue-html、html、javascript、shellscript
 * @param {{ start: number, end: number }[]} marks - 要強調的範圍（字串索引）
 * @return {string}
 */
export function highlight(code, lang, marks = []) {
  return highlighter.codeToHtml(code, {
    lang,
    theme: THEME,
    // 主題底色換成站上其他 <pre>（輸出結果）的底色，兩者並排時一致
    colorReplacements: { '#282c34': '#333333' },
    decorations: marks.map(({ start, end }) => ({
      start,
      end,
      properties: { class: 'code-block__em' }
    }))
  })
}
