import { inject, markRaw, reactive, readonly } from 'vue'
import type { DeepReadonly } from 'vue'
import { dropdownContextKey } from '../../../injectionKeys'
import type { DropdownContext, DropdownState } from '../../../injectionKeys'
import type { OptionStatusMap } from '../../../types'
import createDict from '../../../utils/createDict'
import normalizeOperators from '../../../utils/operators'
import { defaultDropdownProps } from '../models'

/** `DropdownState.selectedTags` 的元素：運算子＋值 */
export const selectedSignature = (operator: string, value: string | null): string =>
  JSON.stringify([operator, value])

/**
 * option 所屬 dropdown 的 context。option 不在 `<v-tag-dropdown>` 裡時用預設值：
 * 沒有標題、不必搜尋也不全部列出、只有預設運算子；`inDropdown` 為 false 時 option 要自己觀察內容變化
 */
export function injectDropdownContext(): DropdownContext & { inDropdown: boolean } {
  const context = inject(dropdownContextKey, null)
  if (context != null) {
    return { ...context, inDropdown: true }
  }
  const state: DropdownState = {
    isDone: false,
    displayAll: false,
    titleHtml: null,
    classList: [],
    contentVersion: 0,
    isAnyOptionSearchMatched: false,
    operators: normalizeOperators([]),
    selectedTags: markRaw(new Set<string>()),
    isKeyUsed: false
  }
  return {
    props: defaultDropdownProps,
    state: readonly(reactive(state)) as DeepReadonly<DropdownState>,
    optionStatus: createDict() as OptionStatusMap,
    inDropdown: false
  }
}
