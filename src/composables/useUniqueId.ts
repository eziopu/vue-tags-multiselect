import { useId } from 'vue'

/**
 * 元件內唯一的 id（aria-controls／aria-activedescendant 用），要在 setup 同步呼叫。
 * 用 Vue 的 useId()：SSR 與 hydration 一致；同一頁有多個 Vue app 時要各自設 `app.config.idPrefix`
 */
export default function useUniqueId(prefix: string): string {
  return `${prefix}-${useId()}`
}
