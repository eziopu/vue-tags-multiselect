import { provide } from 'vue'
import type { OptionHandle } from '../types'
import { appRegisterOptionKey, appSelectOptionKey } from '../injectionKeys'

/**
 * option 註冊表：主元件要「請某個 option 自己選取」時（pushTag()、tag 輸入框按 Enter 對到既有 option）
 * 直接找到它呼叫，不再透過共享的 reactive 物件讓每個 option 都 watch。
 */
export default function useOptionRegistry() {
  const handles = new Set<OptionHandle>()

  const registerOption = (handle: OptionHandle): (() => void) => {
    handles.add(handle)
    return () => {
      handles.delete(handle)
    }
  }

  const find = (predicate: (handle: OptionHandle) => boolean): OptionHandle | undefined => {
    for (const handle of handles) {
      if (handle.isUsable() && predicate(handle)) {
        return handle
      }
    }
    return undefined
  }

  const findOption = (key: string, value: string) =>
    find((handle) => !handle.isTitle() && handle.key() === key && handle.value() === value)

  const findTitleOption = (key: string) =>
    find((handle) => handle.isTitle() && handle.key() === key)

  /** 請指定的 option 選取；找不到回傳 false */
  const selectOption = (key: string, value: string, operator: string | null = null): boolean => {
    const handle = findOption(key, value)
    if (handle == undefined) {
      return false
    }
    handle.select(operator)
    return true
  }

  provide(appRegisterOptionKey, registerOption)
  provide(appSelectOptionKey, selectOption)

  return {
    findTitleOption,
    selectOption
  }
}
