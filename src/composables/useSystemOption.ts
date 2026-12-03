import { computed, provide, readonly } from 'vue'
import type { DropdownStatusMap, OperatorOption } from '../types'
import type { UseSystemOptionDeps } from './types'
import createDict from '../utils/createDict'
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

  const isUndoOptionVisible = computed(() => {
    return stashTag.key != null && isEditMode.value == false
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

  const elOptionUndo = (): void => {
    if (undoStashTag()) {
      // 暫存 tag 還在，回到輸入框時不要初始化（同選運算子）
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

  const isStillOptionsCanSelected = (): boolean => {
    // const dropdownStatus = { country: { isDown: true, isAllOptionSelected: true }, country2: { isDown: false, isAllOptionSelected: false }, ... } (reactive)
    // const tagsGroupByKey = { "country": ["val1", "val2"], "country2": ["val1"] } (computed)
    const tempTagsGroupByKey: Record<string, (string | null)[]> = Object.assign(createDict(), tagsGroupByKey.value)
    Object.keys(dropdownStatus).forEach((key) => {
      if (
        dropdownStatus[key].isDown == true &&
        tempTagsGroupByKey[key] != undefined
      ) {
        delete tempTagsGroupByKey[key]
      }
    })
    return Object.keys(tempTagsGroupByKey).length > 0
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
