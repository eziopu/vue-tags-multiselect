import { computed, provide, readonly } from 'vue'
import type { DropdownStatusMap, OperatorOption } from '../types'
import type { UseSystemOptionDeps } from './types'
import { appIsUndoOptionVisibleKey, appIsORConjunctionOptionVisibleKey } from '../injectionKeys'

/** 系統選單（Undo、運算子、OR）要列出哪些項目；點了之後的動作在 useFlow */
export default function useSystemOption(dep: UseSystemOptionDeps) {
  const { tagsGroupByTitle, tagsGroupByKey, stashTag, conjunction, isORChosen, phase, isPicking } =
    dep

  const dropdownStatus: DropdownStatusMap = dep.dropdownStatus

  // ============== COMPUTED ==============

  // 還沒選標題時才有：已經有 tag、還沒全部選完，而且至少一個用過的 key 還能再加值
  const isORConjunctionOptionVisible = computed(() => {
    if (
      phase.value != 'key' ||
      tagsGroupByTitle.value.length == 0 ||
      dep.isAllDropdownIsDown.value == true
    ) {
      return false
    }
    if (isStillOptionsCanSelected() == false) {
      return false
    }

    return conjunction.value == ''
  })

  // 選了標題後退回；使用者點了 OR 後也會出現，用來退出 OR、回到一般清單
  const isUndoOptionVisible = computed(() => {
    return isPicking.value || (phase.value == 'key' && isORChosen.value == true)
  })

  // 選了標題、但該 dropdown 有多個運算子還沒選時，列出運算子讓使用者選
  const pendingOperators = computed<OperatorOption[]>(() => {
    if (phase.value != 'operator') {
      return []
    }
    return dropdownStatus[stashTag.key!]?.operators ?? []
  })

  // ============== METHODS ==============

  // 點 OR 後只列出用過的 key，所以至少要有一個用過的 key 還看得到、而且能再選值，OR 才有意義
  // （dropdown 設了 hidden／disabled、或剩下的值都停用都不算）。
  // 從輸入框直接建立的 tag（沒有 key）或對不到 dropdown 的 key 也不算
  const isStillOptionsCanSelected = (): boolean => {
    return Object.keys(tagsGroupByKey.value).some((key) => {
      const status = dropdownStatus[key]
      return status != undefined && status.isDown == false && status.isSelectable == true
    })
  }

  // ============== PROVIDE ==============

  provide(appIsUndoOptionVisibleKey, readonly(isUndoOptionVisible))
  provide(appIsORConjunctionOptionVisibleKey, readonly(isORConjunctionOptionVisible))

  return {
    isUndoOptionVisible,
    isORConjunctionOptionVisible,
    pendingOperators
  }
}
