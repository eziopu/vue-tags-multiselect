import { computed, shallowReactive } from 'vue'
import type { OptionContent, OptionHandle } from '../types'

/** 索引的 key：標題 option 的 value 是 null（標題以 dropdown 的 value 註冊，自己的 value 不算） */
const indexKey = (key: string, value: string | null): string => JSON.stringify([key, value])

/**
 * option 註冊表：主元件要「請某個 option 自己選取」時（pushTag()、tag 輸入框按 Enter 對到既有 option）
 * 直接找到它呼叫，不再透過共享的 reactive 物件讓每個 option 都 watch。
 */
export default function useOptionRegistry() {
  const handles = shallowReactive(new Set<OptionHandle>())

  const registerOption = (handle: OptionHandle): (() => void) => {
    handles.add(handle)
    return () => {
      handles.delete(handle)
    }
  }

  // 依 key＋value 分組（保留註冊順序）。外部設 v-model 時每個 tag 都要查，逐一掃過全部 option 會是 tag 數 × option 數；
  // 只在查的時候才建，之後有 option 註冊、卸載或 key／value 改變才重建。
  // 重複而被隱藏的 option 隨時會變，不放進索引，查的時候再挑第一個能用的
  const index = computed(() => {
    const groups = new Map<string, OptionHandle[]>()
    for (const handle of handles) {
      const id = indexKey(handle.key(), handle.isTitle() ? null : handle.value())
      const group = groups.get(id)
      if (group == undefined) {
        groups.set(id, [handle])
      } else {
        group.push(handle)
      }
    }
    return groups
  })

  const find = (key: string, value: string | null): OptionHandle | undefined =>
    index.value.get(indexKey(key, value))?.find((handle) => handle.isUsable())

  const findOption = (key: string, value: string) => find(key, value)

  const findTitleOption = (key: string) => find(key, null)

  /** 請指定的 option 選取；找不到回傳 false */
  const selectOption = (key: string, value: string, operator: string | null = null): boolean => {
    const handle = findOption(key, value)
    if (handle == undefined) {
      return false
    }
    handle.select(operator)
    return true
  }

  /** 某個 option 的內容（value 為 null 時是標題 option）；找不到為 null */
  const findOptionContent = (key: string, value: string | null): OptionContent | null =>
    (value == null ? findTitleOption(key) : findOption(key, value))?.content ?? null

  return {
    registerOption,
    findOptionContent,
    findTitleOption,
    selectOption
  }
}
