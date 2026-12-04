import { computed, provide, readonly, watch } from 'vue'
import type { DropdownStatusMap, OperatorOption } from '../types'
import type { UseSystemOptionDeps } from './types'
import {
  appIsUndoOptionVisibleKey,
  appIsORConjunctionOptionVisibleKey,
} from '../injectionKeys'

export default function useSystemOption(dep: UseSystemOptionDeps) {
  // ============== DATA ================

  const tagsGroupByTitle = dep.tagsGroupByTitle

  const stashTag = dep.stashTag

  const focusReInit = dep.focusReInit

  const elInputValue = dep.elInputValue

  const conjunction = dep.conjunction

  const dropdownStatus: DropdownStatusMap = dep.dropdownStatus

  // ============== COMPUTED ==============

  const isEditMode = dep.isEditMode
  const tagsGroupByKey = dep.tagsGroupByKey
  const isAllDropdownIsDown = dep.isAllDropdownIsDown

  const isORConjunctionOptionVisible = computed(() => {
    if (
      tagsGroupByTitle.value.length == 0 ||
      isAllDropdownIsDown.value == true ||
      isEditMode.value == true ||
      stashTag.key != null
    ) {
      return false
    }
    if (isStillOptionsCanSelected() == false) {
      return false
    }

    return conjunction.value == ''
  })

  const isORChosen = dep.isORChosen

  // 使用者選的 OR 只用一次：新增了 tag 就回到一般清單。
  // 不靠回到輸入框時的初始化：鍵盤 Enter 選取時焦點一直在輸入框，不會再觸發 focus
  watch(
    () => dep.tags.length,
    (length, oldLength) => {
      if (length > oldLength && isORChosen.value == true) {
        dep.log('tag added, leave the OR conjunction')
        conjunction.value = ''
      }
    }
  )

  // 選了標題後退回；使用者點了 OR 後也會出現，用來退出 OR、回到一般清單
  const isUndoOptionVisible = computed(() => {
    return (stashTag.key != null || isORChosen.value == true) && isEditMode.value == false
  })

  // 選了標題、但該 dropdown 有多個運算子還沒選時，列出運算子讓使用者選
  const pendingOperators = computed<OperatorOption[]>(() => {
    if (stashTag.key == null || stashTag.operator != null || isEditMode.value == true) {
      return []
    }
    return dropdownStatus[stashTag.key]?.operators ?? []
  })

  // ============== METHODS ==============

  const setStashTag = dep.setStashTag
  const elAppFocus = dep.elAppFocus

  /**
   * 暫存 tag 退一步：已選運算子（而且 dropdown 有多個運算子可選）→ 回到選運算子；否則清掉暫存 tag。
   * Undo 與 Backspace 共用
   * @returns 是否只退回運算子（暫存 tag 還在）
   */
  const undoStashTag = (): boolean => {
    const operators = stashTag.key == null ? [] : dropdownStatus[stashTag.key]?.operators ?? []
    if (stashTag.operator != null && operators.length > 1) {
      dep.log('undo, back to choosing the operator')
      stashTag.operator = null
      stashTag.operatorElm = null
      elInputValue.value = ''
      return true
    }
    dep.log('undo, reset stashTag')
    setStashTag()
    return false
  }

  /** Undo 一次退一步，同 Backspace：運算子 → 標題 → 使用者選的 OR */
  const elOptionUndo = (): void => {
    if (stashTag.key == null) {
      // 沒有暫存 tag：退出使用者選的 OR（鍵盤 Enter 時不會觸發回到輸入框的初始化，所以自己重設）
      dep.log('undo, leave the OR conjunction')
      conjunction.value = ''
      elInputValue.value = ''
      elAppFocus()
      return
    }
    if (undoStashTag() || isORChosen.value == true) {
      // 暫存 tag 還在（退回選運算子），或退回到使用者選的 OR：回到輸入框時不要初始化，否則 OR 會被重設
      elInputValue.value = ''
      focusReInit.value = false
    }
    elAppFocus()
  }

  const elOptionORConjunction = (): void => {
    dep.log('OR conjunction, reset input value refocus app')
    elInputValue.value = ''
    conjunction.value = 'OR'

    focusReInit.value = false
    elAppFocus()
  }

  const selectOperator = (operator: OperatorOption): void => {
    dep.log(`operator "${operator.value}" selected, refocus app`)
    stashTag.operator = operator.value
    stashTag.operatorElm = operator.label
    elInputValue.value = ''

    focusReInit.value = false
    elAppFocus()
  }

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
  provide(
    appIsORConjunctionOptionVisibleKey,
    readonly(isORConjunctionOptionVisible)
  )

  return {
    isUndoOptionVisible,
    isORConjunctionOptionVisible,

    elOptionUndo,
    elOptionORConjunction,
    undoStashTag,

    pendingOperators,
    selectOperator,
  }
}
