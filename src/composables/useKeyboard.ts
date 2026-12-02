import { ref, shallowRef, computed, nextTick, watch, provide } from 'vue'
import { APP_KEYDOWN_LOCK_BY_TAG_INPUT_FOCUS } from '../timeouts'
import useSafeTimeout from './useSafeTimeout'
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
        (tagValues[tagValues.length - 1 - value] as HTMLElement).click()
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

  const getDisplayOptionElms = (): NodeListOf<Element> => {
    return elDropdown.value!.querySelectorAll('.v-option:not(.hidden)')
  }

  const getTagValueElms = (): NodeListOf<Element> => {
    return elTags.value!.querySelectorAll('.v-tag__value')
  }

  const publicLog = dep.log
  const log = (context: string, type: string = 'info'): void => {
    publicLog('keydown', context, type)
  }

  const init = dep.init
  const isPassTagInputBlur = dep.isPassTagInputBlur
  /**
   * @param options.fromTagInput tag 輸入框的游標已到頭，把左右鍵轉過來切換 tag（此時忽略 horizontalLock）
   */
  const handleKeydown = async (event: KeyboardEvent, options: { fromTagInput?: boolean } = {}): Promise<void> => {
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
          const isDisplayed = option != null && [...getDisplayOptionElms()].includes(option)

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

        try {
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
            throw ''
          }

          if (isExecuted == false && tagsGroupByTitle.value.length != 0) {
            if (props.merge == true) {
              const ids = tagsGroupByTitle.value[
                tagsGroupByTitle.value.length - 1
              ].values.map((value) => value.id)

              log(`delete tags`)
              deleteTags(ids)
              throw ''
            } else {
              log(`delete the last tag`)
              deleteTags([tags[tags.length - 1].id])
              throw ''
            }
          }
        } catch (msg) {
          if (msg != '') {
            log(msg as string, 'error')
          }
        }
        break
      }

      case 'ArrowUp':
      case 'ArrowDown': {
        log(`get ${event.key}`)
        event.preventDefault()
        await nextTick()

        try {
          if (keydown.verticalLock == true) throw 'locked'
          const displayOptions = getDisplayOptionElms()
          const numElements = displayOptions.length || 0
          let newIndex =
            event.key == 'ArrowUp'
              ? keydown.verticalIndex - 1
              : keydown.verticalIndex + 1

          const navigationMaxNumber = editTagId.value == -1 ? -1 : -2

          if (newIndex <= navigationMaxNumber) {
            newIndex = numElements - 1
          } else if (newIndex >= numElements) {
            newIndex = editTagId.value == -1 ? 0 : -1
          }

          keydown.verticalIndex = newIndex
        } catch (error) {
          if (error != 'locked') {
            log(error as string, `error`)
            keydown.verticalIndex = -1
          }
        }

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
  }
}
