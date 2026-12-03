import { ref, shallowRef, computed, nextTick, watch, provide } from 'vue'
import { APP_KEYDOWN_LOCK_BY_TAG_INPUT_FOCUS } from '../timeouts'
import useSafeTimeout from './useSafeTimeout'
import isImeKeydown from '../utils/isImeKeydown'
import { appHandleKeydownKey, appKeyboardActiveOptionKey } from '../injectionKeys'
import { DEFAULT_OPERATOR } from '../models'
import type { AppProps } from '../types'
import type { UseKeyboardDeps } from './types'

export default function useKeyboard(props: Readonly<AppProps>, dep: UseKeyboardDeps) {
  // ============== DEPENDENCIES ==============

  const focusApp = dep.focusApp

  const tags = dep.tags

  const tagsGroupByTitle = dep.tagsGroupByTitle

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
      keydown.enterLock = false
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
  const { safeTimeout } = useSafeTimeout()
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
    safeTimeout(() => {
      if (isActiveElementContainApp() == true) {
        const actElm = document.activeElement as HTMLElement
        const isTagValueInput = actElm.classList.contains('v-tag__value--input')
        keydown.horizontalLock = isTagValueInput
        keydown.backspaceLock = isTagValueInput
        keydown.enterLock = isTagValueInput
      }
    }, APP_KEYDOWN_LOCK_BY_TAG_INPUT_FOCUS)
  })

  // ============== METHODS ==============

  const setStashTag = dep.setStashTag

  const deleteTags = dep.deleteTags

  const isDuplicateTag = dep.isDuplicateTag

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

  /**
   * @param options.fromTagInput tag 輸入框的游標已到頭，把左右鍵轉過來切換 tag（此時忽略 horizontalLock）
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
        if (keydown.enterLock == true) {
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

          // 同一個值（含運算子）已經有 tag 時不再建一個，其餘照建立成功處理（清掉輸入）
          if (
            props.create == true &&
            stashTag.key == null &&
            isEditMode.value == false
          ) {
            if (isDuplicateTag(null, newTag.value, DEFAULT_OPERATOR)) {
              log(`the tag already exists, not generated`, 'warning')
            } else {
              log(`generate a tag`)
              setTagToTags(newTag)
            }
            log(`initialize`)
            init()
          }

          if (
            stashTag.key != null &&
            stashTag.value == null &&
            stashTag.operator != null &&
            stashTag.custom == true
          ) {
            if (isDuplicateTag(stashTag.key, newTag.value, stashTag.operator)) {
              log(`the tag already exists, not generated`, 'warning')
            } else {
              log(`generate a tag`)
              setTagToTags({
                ...stashTag,
                ...newTag,
              })
            }
            setStashTag()
            log(`initialize`)
            init()
          }
        }

        break

      case 'Delete':
      case 'Backspace': {
        log(`get ${event.key}`)
        if (elInputValue.value != '' || keydown.backspaceLock == true) {
          return
        }
        event.preventDefault()
        handleBackspace()
        break
      }

      case 'ArrowUp':
      case 'ArrowDown': {
        log(`get ${event.key}`)
        event.preventDefault()
        await nextTick()

        if (keydown.verticalLock == true) {
          break
        }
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
        if (options.fromTagInput == true) {
          keydown.horizontalLock = false
        }
        // 正在編輯 tag 的輸入框、或主輸入框有字時，左右鍵用來移動游標，不切換 tag（比照 Backspace）
        if (keydown.horizontalLock == true || elInputValue.value != '') {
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
  /** Backspace／Delete（輸入框沒有字時）：依序退回暫存 tag、刪除編輯中的 tag、取消 OR、刪除最後一個 tag */
  const handleBackspace = (): void => {
    let isExecuted = false

    if (stashTag.key != null && stashTag.value == null) {
      log(`clear stashTag`)
      setStashTag()
      isExecuted = true
    }

    if (isEditMode.value == true && stashTag.custom == false) {
      log(`delete the tag`)
      deleteTags([editTagId.value])
      focusApp()
      isExecuted = true
    }

    // 只清掉使用者透過系統 option 選的 OR；props 固定的 OR／AND 不受 Backspace 影響
    if (
      conjunction.value == 'OR' &&
      props.conjunction != 'OR' &&
      props.conjunction != 'AND'
    ) {
      log(`clear conjunction`)
      conjunction.value = ''
      return
    }

    if (isExecuted || tagsGroupByTitle.value.length == 0) {
      return
    }

    if (props.merge == true) {
      const lastGroup = tagsGroupByTitle.value[tagsGroupByTitle.value.length - 1]
      log(`delete tags`)
      deleteTags(lastGroup.values.map((value) => value.id))
    } else {
      log(`delete the last tag`)
      deleteTags([tags[tags.length - 1].id])
    }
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

  const handleSystemOption = (): void => {
    if (isUndoOptionVisible.value) {
      log(`click undo option`)
      elOptionUndo()
    }
    if (isORConjunctionOptionVisible.value) {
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
