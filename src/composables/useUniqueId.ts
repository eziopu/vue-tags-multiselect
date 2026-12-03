import * as Vue from 'vue'

let counter = 0

/**
 * 元件內唯一的 id（aria-controls／aria-activedescendant 用），要在 setup 同步呼叫。
 * Vue 3.5 以上用 useId()（SSR 與 hydration 一致）；peer 下限 3.4 沒有它，退回模組內計數。
 * 用 namespace import 讀取：3.4 的 ESM 沒有 useId 這個 named export，直接 import 會在載入時失敗
 */
export default function useUniqueId(prefix: string): string {
  const vueUseId = (Vue as { useId?: () => string }).useId
  const id = typeof vueUseId === 'function' ? vueUseId() : `${++counter}`
  return `${prefix}-${id}`
}
