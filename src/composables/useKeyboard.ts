import { ref, shallowRef, computed, nextTick, watch, provide } from 'vue'
import isImeKeydown from '../utils/isImeKeydown'
import { appHandleKeydownKey, appKeyboardActiveOptionKey } from '../injectionKeys'
import type { AppProps } from '../types'
import type { UseKeyboardDeps } from './types'

export default function useKeyboard(props: Readonly<AppProps>, dep: UseKeyboardDeps) {
  // ============== DEPENDENCIES ==============

  const focusApp = dep.focusApp

  const tags = dep.tags


  const conjunction = dep.conjunction

  const keydown = dep.keydown

  const elInputValue = dep.elInputValue

  const isEditMode = dep.isEditMode

  const stashTag = dep.stashTag

  const setTagToTags = dep.setTagToTags

  // ============== REFS ================

  const elDropdown = dep.elDropdown

  const elTags = dep.elTags

  // ============== COMPUTED ==============

  const appIsLock = dep.appIsLock

  // ============== WATCH ==============

  // 鍵盤上下選到的 option。由各 option 依此加上 hover 樣式，不直接改 option 的 classList：
  // option 的 class 由 Vue 渲染，重新渲染時手動加的 class 會被蓋掉
  const keyboardActiveOption = shallowRef<HTMLElement | null>(null)
  watch(
    () => keydown.verticalIndex,
    async (value: number) => {
      await nextTick()
      if (value == -1) {
        keyboardActiveOption.value = null
        return
      }
      keyboardActiveOption.value = (getDisplayOptionElms()[value] as HTMLElement | undefined) ?? null
      // 選項多到選單在捲動時，把鍵盤選到的 option 捲進看得到的範圍（jsdom 沒有 scrollIntoView）
      keyboardActiveOption.value?.scrollIntoView?.({ block: 'nearest' })
    }
  )

  const horizontalClickEnable = ref(true)
  const isActiveElementContainApp = dep.isActiveElementContainApp
  const focusReInit = dep.focusReInit
  watch(
    () => keydown.horizontalIndex,
    async (value: number) => {
      if (horizontalClickEnable.value == false) {
        horizontalClickEnable.value = true
        return
      }
      await nextTick()
      const tagValues = getTagValueElms()
      if (value != -1) {
        (tagValues[tagValues.length - 1 - value] as HTMLElement | undefined)?.click()
      } else {
        if (isActiveElementContainApp() == true) {
          focusReInit.value = true
          focusApp()
        }
      }
    }
  )

  const editTagId = dep.editTagId
  watch(editTagId, async (value: number) => {
    if (value == -1) {
      return
    }

    await nextTick()
    const tagValues = getTagValueElms()

    for (let index = 0; index < tagValues.length; index++) {
      const targetIndex = tagValues.length - 1 - index
      if (
        Number((tagValues[index] as HTMLElement).dataset.tagId) == value &&
        keydown.horizontalIndex != targetIndex
      ) {
        horizontalClickEnable.value = false
        keydown.horizontalIndex = targetIndex
      }
    }
  })

  // ============== METHODS ==============

  const setStashTag = dep.setStashTag

  const deleteTags = dep.deleteTags


  // 這兩個常在 await nextTick() 之後呼叫，元件可能已卸載：沒有元素就當成空的
  const getDisplayOptionElms = (): Element[] => {
    return elDropdown.value ? [...elDropdown.value.querySelectorAll('.v-option:not(.hidden)')] : []
  }

  const getTagValueElms = (): Element[] => {
    return elTags.value ? [...elTags.value.querySelectorAll('.v-tag__value')] : []
  }

  const publicLog = dep.log
  const log = (context: string, type: string = 'info'): void => {
    publicLog('keydown', context, type)
  }

  const init = dep.init
  const isPassTagInputBlur = dep.isPassTagInputBlur

  /** 事件來自 option 裡內嵌的元素（例如 pushTag 搭配的 DatePicker 輸入框）：按鍵交給該元素自己處理 */
  const isFromOptionContent = (event: KeyboardEvent): boolean => {
    const target = event.target
    if (!(target instanceof Element)) {
      return false
    }
    const option = target.closest('.v-option')
    // 只看自己選單裡的 option：本元件被放在別的元件的 option 裡時，自己的輸入框照常處理
    return option != null && option !== target && elDropdown.value?.contains(option) == true
  }

  /** 事件來自 tag 的值輸入框（就地編輯 custom 值）：Enter、Backspace、左右鍵由那個輸入框自己處理 */
  const isFromTagInput = (event: KeyboardEvent): boolean => {
    return event.target instanceof Element && event.target.classList.contains('v-tag__value--input')
  }

  /**
   * @param options.fromTagInput tag 輸入框的游標已到頭，把左右鍵轉過來切換 tag
   */
  const handleKeydown = async (event: KeyboardEvent, options: { fromTagInput?: boolean } = {}): Promise<void> => {
    if (isFromOptionContent(event)) {
      return
    }

    // 輸入法組字中的按鍵交給輸入法（macOS 的 Chrome 送真正的 key 並帶 isComposing；
    // Safari 確認選字的 Enter 在組字結束後才送，keyCode 為 229）
    if (isImeKeydown(event)) {
      return
    }

    if (props.keyboard == false) {
      log(
        'method is not yet enabled because the props keyboard value is false.',
        'warning'
      )
      return
    }

    if (appIsLock.value == true) {
      log('method is not yet enabled while the app is locked', 'warning')
      return
    }

    switch (event.key) {
      case 'Enter':
        log(`get ${event.key}`)
        // tag 輸入框的 Enter 由它自己確認；有 option 被鍵盤選到時才由這裡選取該 option
        if (isFromTagInput(event) && keydown.verticalIndex == -1) {
          return
        }
        event.preventDefault()
        await nextTick()

        if (keydown.verticalIndex != -1) {
          // 只選鍵盤選到、而且還顯示著的 option（搜尋後可能已被隱藏）
          const option = keyboardActiveOption.value
          const isDisplayed = option != null && getDisplayOptionElms().includes(option)

          if (isDisplayed) {
            if (isHoverSystemOption() == true) {
              handleSystemOption()
            } else {
              log(`click option`)
              isPassTagInputBlur.value = true
              option!.click()
            }
            keydown.verticalIndex = -1
            elInputValue.value = ''
            log(`vertical index to initialize`)
            log(`input value reset`)
          }
        }

        if (elInputValue.value != '') {
          const newTag = {
            displayValue: true,
            value: elInputValue.value,
          }

          // 同一個值（含運算子）已經有 tag 時 setTagToTags 不會再建一個，其餘照建立成功處理（清掉輸入）
          if (
            props.creatable == true &&
            stashTag.key == null &&
            isEditMode.value == false
          ) {
            setTagToTags(newTag)
            log(`initialize`)
            init()
          }

          if (
            stashTag.key != null &&
            stashTag.value == null &&
            stashTag.operator != null &&
            stashTag.custom == true
          ) {
            setTagToTags({
              ...stashTag,
              ...newTag,
            })
            setStashTag()
            log(`initialize`)
            init()
          }
        }

        break

      case 'Delete':
      case 'Backspace': {
        log(`get ${event.key}`)
        if (elInputValue.value != '' || isFromTagInput(event)) {
          return
        }
        event.preventDefault()
        handleBackspace()
        break
      }

      case 'Escape':
        log(`get ${event.key}`)
        handleEscape(event)
        break

      case 'ArrowUp':
      case 'ArrowDown': {
        log(`get ${event.key}`)
        event.preventDefault()
        // 按 Esc 關掉的選單，用上下鍵再打開
        dep.reopenDropdown()
        await nextTick()

        const numElements = getDisplayOptionElms().length
        let newIndex =
          event.key == 'ArrowUp'
            ? keydown.verticalIndex - 1
            : keydown.verticalIndex + 1

        // 編輯 tag 時多一個「-1」停在輸入框（不選任何 option）
        const navigationMaxNumber = editTagId.value == -1 ? -1 : -2

        if (newIndex <= navigationMaxNumber) {
          newIndex = numElements - 1
        } else if (newIndex >= numElements) {
          newIndex = editTagId.value == -1 ? 0 : -1
        }

        keydown.verticalIndex = newIndex
        break
      }

      case 'ArrowLeft':
      case 'ArrowRight': {
        log(`get ${event.key}`)
        // 正在編輯 tag 的輸入框、或主輸入框有字時，左右鍵用來移動游標，不切換 tag（比照 Backspace）；
        // tag 輸入框的游標已到頭時，它會帶 fromTagInput 轉過來
        if ((options.fromTagInput != true && isFromTagInput(event)) || elInputValue.value != '') {
          break
        }
        // 要在 await 之前呼叫：await 之後事件已經處理完，preventDefault 沒有作用
        event.preventDefault()
        await nextTick()

        keydown.verticalIndex = -1
        const tagValues = getTagValueElms()
        const numElements = tagValues.length || 0
        let newIndex =
          event.key == 'ArrowRight'
            ? keydown.horizontalIndex - 1
            : keydown.horizontalIndex + 1

        if (newIndex == -2 && keydown.horizontalIndex == -1) {
          newIndex = numElements - 1
        }
        if (newIndex >= numElements) {
          newIndex = -1
        }

        keydown.horizontalIndex = newIndex
        break
      }
    }
  }
  /**
   * Esc（WAI-ARIA combobox），一次做一件事：
   * 編輯 tag 中 → 取消編輯（tag 維持原樣；custom 值的輸入框已在自己的 keydown 退回原值），回到主輸入框、選單保持關閉；
   * 選單開著 → 關閉選單，輸入的字與進行中的 tag 保留；
   * 選單已關 → 清掉輸入的字與進行中的 tag（標題、運算子、選的 OR），已完成的 tag 不動。
   * 沒有可做的事就不攔截，讓外層（例如對話框）照常處理 Esc；有處理時停止冒泡，外層不會同時關閉
   */
  const handleEscape = (event: KeyboardEvent): void => {
    const consume = (): void => {
      event.preventDefault()
      event.stopPropagation()
    }

    if (editTagId.value != -1) {
      log(`cancel editing the tag`)
      consume()
      dep.dismissDropdown()
      init()
      focusReInit.value = true
      focusApp()
      return
    }

    if (dep.isElDropdownVisible.value == true) {
      log(`close the dropdown`)
      consume()
      dep.dismissDropdown()
      keydown.verticalIndex = -1
      return
    }

    if (elInputValue.value != '' || stashTag.key != null || dep.isORChosen.value == true) {
      log(`clear the input and the unfinished tag`)
      consume()
      init()
    }
  }

  /** Backspace／Delete（輸入框沒有字時）：依序退回暫存 tag、刪除編輯中的 tag、取消 OR、刪除最後一個 tag */
  // 一次退一步，順序與選取相反：運算子 → 標題 → 使用者選的 OR → 最後一個值
  const handleBackspace = (): void => {
    if (stashTag.key != null && stashTag.value == null) {
      dep.undoStashTag()
      return
    }

    if (isEditMode.value == true && stashTag.custom == false) {
      log(`delete the tag`)
      deleteTags([editTagId.value])
      focusApp()
      return
    }

    // 只清掉使用者透過系統 option 選的 OR；props 固定的 OR／AND 不受 Backspace 影響
    if (dep.isORChosen.value == true) {
      log(`clear conjunction`)
      conjunction.value = ''
      return
    }

    if (tags.length == 0) {
      return
    }

    // merge 時最後一個 tag 也是最後一組的最後一個值（該組會排到最後），一次只刪它
    log(`delete the last tag`)
    deleteTags([tags[tags.length - 1].id])
  }

  const isUndoOptionVisible = dep.isUndoOptionVisible
  const isORConjunctionOptionVisible = dep.isORConjunctionOptionVisible
  const elOptionUndo = dep.elOptionUndo
  const elOptionORConjunction = dep.elOptionORConjunction

  const isHoverSystemOption = (): boolean => {
    return (
      keydown.verticalIndex == 0 &&
      (isUndoOptionVisible.value || isORConjunctionOptionVisible.value)
    )
  }

  // 只執行一個：Undo 退回後 OR 可能剛好變成可見，不能接著被點下去
  const handleSystemOption = (): void => {
    if (isUndoOptionVisible.value) {
      log(`click undo option`)
      elOptionUndo()
    } else if (isORConjunctionOptionVisible.value) {
      log(`click OR conjunction option`)
      elOptionORConjunction()
    }
  }

  // ============== PROVIDE ==============
  provide(appHandleKeydownKey, handleKeydown)
  provide(appKeyboardActiveOptionKey, computed(() => keyboardActiveOption.value))

  return {
    handleKeydown,
    keyboardActiveOption,
  }
}
