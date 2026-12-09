import { computed, watch } from 'vue'
import type { OperatorOption, TagModel } from '../types'
import type { UseFlowDeps } from './types'

/**
 * 選取流程目前在哪一步：
 *
 * ```
 * key ──選標題──▶ operator ──選運算子──▶ value ──選值／Enter──▶ key（多一個 tag）
 *  ▲      （只有一個運算子時跳過 operator）        │
 *  └──────────────── back()：一次退一步 ◀──────────┘
 * ```
 *
 * - `editing`：點 tag 的值進入，選了 option、確認或取消後結束（回到 `key`）
 * - 使用者在系統選單點了 OR（`isORChosen`）和 `key`／`operator`／`value` 同時成立：
 *   `key` 這一步只列出用過的 key，加完一個 tag 就退出 OR
 */
export type Phase = 'key' | 'operator' | 'value' | 'editing'

/**
 * 選取流程：目前的階段與階段之間的轉換。改變進行中狀態（暫存 tag、編輯、使用者選的 OR）的操作都經過這裡，
 * 滑鼠、鍵盤、子元件與 pushTag() 走同一組轉換
 */
export default function useFlow(dep: UseFlowDeps) {
  const { stashTag, editTagId, isORChosen, elInputValue, dropdownStatus } = dep

  const phase = computed<Phase>(() => {
    if (editTagId.value != -1) return 'editing'
    if (stashTag.key == null) return 'key'
    if (stashTag.operator == null) return 'operator'
    return 'value'
  })

  /** 選了標題、還沒選完值（畫面上有暫存 tag） */
  const isPicking = computed(() => phase.value == 'operator' || phase.value == 'value')

  // ============== key → operator → value ==============

  /** 選了 dropdown 的標題：成為暫存 tag；只有一個運算子時已直接帶入，跳到 value */
  const pickTitle = (tag: Partial<TagModel>): void => {
    dep.setStashTag(tag)
    dep.refocus({ keepState: true })
  }

  const pickOperator = (operator: OperatorOption): void => {
    dep.log('pickOperator', `operator "${operator.value}" selected, refocus app`)
    stashTag.operator = operator.value
    stashTag.operatorElm = operator.label
    elInputValue.value = ''
    dep.refocus({ keepState: true })
  }

  /** 完成一個 tag（選了值），回到 key */
  const finishTag = (tag: Partial<TagModel>): void => {
    dep.setTagToTags(tag)
    dep.setStashTag()
    dep.refocus()
  }

  // applyOptionTag 正在用 option 改寫編輯中的 tag。焦點移回主輸入框時 tag 的輸入框會失焦，
  // 那時不能再把打的字寫回（會蓋掉 option）。只在這個同步呼叫內有效，不會留到之後別次的失焦
  let isApplyingOptionToEdit = false

  /**
   * 點了一個 option（滑鼠、鍵盤 Enter、selected、pushTag()、編輯中輸入的值對到 option 都經過這裡）：
   * 編輯中選了同一個 dropdown 的值 → 用 option 改寫編輯中的 tag 並結束編輯；標題 → 選標題；值 → 完成 tag
   */
  const applyOptionTag = (tag: TagModel): void => {
    if (phase.value == 'editing') {
      // 編輯中的暫存 tag 就是被編輯的 tag。別的 dropdown 的 option、標題（pushTag()、之後才掛載的 selected option）
      // 不能拿來改寫它：先結束編輯（和點到別處一樣），再照一般流程選標題或新增 tag
      if (tag.key !== stashTag.key || tag.valueElm == null) {
        finishEditing()
      } else {
        isApplyingOptionToEdit = true
        try {
          dep.updateTag(tag)
          finishEditing()
        } finally {
          isApplyingOptionToEdit = false
        }
        return
      }
    }
    if (tag.valueElm != null) {
      finishTag(tag)
    } else {
      pickTitle(tag)
    }
  }

  // ============== 退一步 ==============

  /**
   * 退一步，順序與選取相反：value → operator（dropdown 有多個運算子時）→ key → 離開使用者選的 OR。
   * 系統選單的 Undo 與 Backspace 共用
   * @returns 有沒有退（已經在最前面時為 false）
   */
  const back = (): boolean => {
    if (isPicking.value) {
      const operators = dropdownStatus[stashTag.key!]?.operators ?? []
      if (phase.value == 'value' && operators.length > 1) {
        dep.log('back', 'to choosing the operator')
        stashTag.operator = null
        stashTag.operatorElm = null
      } else {
        dep.log('back', 'reset stashTag')
        dep.setStashTag()
      }
      elInputValue.value = ''
      return true
    }
    if (isORChosen.value == true) {
      leaveOR()
      elInputValue.value = ''
      return true
    }
    return false
  }

  /** 系統選單的 Undo：退一步後回到主輸入框；還在流程中（暫存 tag、使用者選的 OR）時保留狀態 */
  const undo = (): void => {
    back()
    dep.refocus({ keepState: isPicking.value || isORChosen.value })
  }

  // ============== OR ==============

  /** 系統選單的 OR：只列出用過的 key，為同一個 key 再加一個值 */
  const chooseOR = (): void => {
    dep.log('chooseOR', 'reset input value, refocus app')
    elInputValue.value = ''
    isORChosen.value = true
    dep.refocus({ keepState: true })
  }

  const leaveOR = (): void => {
    dep.log('leaveOR', 'leave the OR conjunction')
    isORChosen.value = false
  }

  // 使用者選的 OR 只用一次：新增了 tag 就回到一般清單。
  // 不靠回到輸入框時的重設：鍵盤 Enter 選取時焦點一直在輸入框，不會有 focus 事件
  watch(
    () => dep.tags.length,
    (length, oldLength) => {
      if (length > oldLength && isORChosen.value == true) {
        leaveOR()
      }
    }
  )

  // ============== editing ==============

  /**
   * 進入編輯某個 tag 的值（點 tag 的值、左右鍵）。暫存 tag 換成 tags 裡那個完整的 tag：
   * 不論是否 merge、從哪裡進入，暫存的內容都一樣
   */
  const startEdit = (id: number): void => {
    const tag = dep.tags.find((item) => item.id === id)
    if (tag == undefined) {
      return
    }
    editTagId.value = id
    elInputValue.value = ''
    dep.setStashTag(tag)
    dep.appEnable()
  }

  /**
   * 結束編輯（寫回之後），回到主輸入框。焦點從 tag 移回主輸入框時本來就會重設；
   * 焦點沒有移動（例如本來就在主輸入框）時也要結束
   */
  const finishEditing = (): void => {
    dep.refocus()
    if (editTagId.value != -1) {
      dep.init('finish editing')
    }
  }

  // 編輯中的 tag 被程式移除（clearTags()、外部改 v-model、刪除）：結束編輯，清掉指著它的暫存 tag。
  // 只收尾內部狀態，不移焦點（程式的改動不搶焦點）
  watch(
    () => editTagId.value != -1 && !dep.tags.some((tag) => tag.id === editTagId.value),
    (isRemoved) => {
      if (isRemoved) {
        dep.init('the edited tag was removed')
      }
    }
  )

  return {
    phase,
    isPicking,

    pickTitle,
    pickOperator,
    finishTag,
    applyOptionTag,
    isApplyingOptionToEdit: (): boolean => isApplyingOptionToEdit,

    back,
    undo,

    chooseOR,
    leaveOR,

    startEdit,
    finishEditing
  }
}
