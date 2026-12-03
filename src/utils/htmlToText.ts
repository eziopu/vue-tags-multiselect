const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
}

/** HTML 轉成純文字（去掉標籤、還原常見的字元實體），供搜尋比對與 aria-label 使用 */
export default function htmlToText(html: string): string {
  return html
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim()
}
