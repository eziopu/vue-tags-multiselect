import { shallowRef, nextTick, watch, onBeforeUnmount } from 'vue'
import isImeKeydown from '../utils/isImeKeydown'
import type { AppProps, LogType } from '../types'
import type { UseKeyboardDeps } from './types'

export default function useKeyboard(props: Readonly<AppProps>, dep: UseKeyboardDeps) {
  // ============== DEPENDENCIES ==============

  const { flow, refocus } = dep

  const tags = dep.tags

  const keydown = dep.keydown

  const elInputValue = dep.elInputValue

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
  // keyboardActiveOption 是依哪一個 verticalIndex 找出來的：上下鍵改了 index、還沒找到新的 option 之前兩者不同
  let resolvedIndex = -1
  watch(
    () => keydown.verticalIndex,
    async (value: number) => {
      await nextTick()
      // 等待期間 index 又變了：交給那一次處理
      if (value != keydown.verticalIndex) {
        return
      }
      resolvedIndex = value
      if (value == -1) {
        keyboardActiveOption.value = null
        return
      }
      keyboardActiveOption.value =
        (getDisplayOptionElms()[value] as HTMLElement | undefined) ?? null
      // 選項多到選單在捲動時，把鍵盤選到的 option 捲進看得到的範圍（jsdom 沒有 scrollIntoView）
      keyboardActiveOption.value?.scrollIntoView?.({ block: 'nearest' })
    }
  )

  /**
   * 清單改變後（打字搜尋、選了標題或運算子、選項換掉、option 被藏起來），鍵盤選到的 option 跟著清單：
   * 還顯示著就更新它在清單裡的位置，下一次上下鍵從它算起；被藏起來或移除了就取消選取，
   * aria-activedescendant 不再指向看不到的 option
   */
  const syncKeyboardActiveOption = (): void => {
    if (keydown.verticalIndex == -1 || resolvedIndex != keydown.verticalIndex) {
      return
    }
    const option = keyboardActiveOption.value
    const index = option == null ? -1 : getDisplayOptionElms().indexOf(option)
    if (index != keydown.verticalIndex) {
      keydown.verticalIndex = index
    }
  }

  // 清單的變化看 DOM：option 是否顯示由各 option 自己決定（hidden class），沒有集中的狀態可以 watch。
  // 元件重新渲染（initialize()）時捲動層會換成新的元素，跟著改觀察的對象
  let listObserver: MutationObserver | undefined
  watch(
    () => elDropdown.value,
    (element) => {
      listObserver?.disconnect()
      if (element == null || typeof MutationObserver === 'undefined') {
        return
      }
      listObserver = new MutationObserver(syncKeyboardActiveOption)
      listObserver.observe(element, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      })
    },
    { immediate: true, flush: 'post' }
  )
  onBeforeUnmount(() => {
    listObserver?.disconnect()
  })

  const editTagId = dep.editTagId

  // ============== METHODS ==============

  const deleteTags = dep.deleteTags

  // 這兩個常在 await nextTick() 之後呼叫，元件可能已卸載：沒有元素就當成空的
  const getDisplayOptionElms = (): Element[] => {
    return elDropdown.value ? [...elDropdown.value.querySelectorAll('.v-option:not(.hidden)')] : []
  }

  /** 畫面上 tag 值的 id，由左到右（merge 時同一組的值排在一起，順序以畫面為準） */
  const getTagValueIds = (): number[] => {
    const elms = elTags.value
      ? [...elTags.value.querySelectorAll<HTMLElement>('.v-tag__value')]
      : []
    return elms.map((elm) => Number(elm.dataset.tagId))
  }

  const publicLog = dep.log
  const log = (context: string, type: LogType = 'info'): void => {
    publicLog('keydown', context, type)
  }

  const init = dep.init

  /**
   * 事件來自 option 或 tag 裡內嵌的元素（例如 pushTag 搭配的 DatePicker 輸入框；tag 直接渲染 option 的內容，
   * 裡面的輸入框、按鈕也在）：按鍵交給該元素自己處理
   */
  const isFromEmbeddedContent = (event: KeyboardEvent): boolean => {
    const target = event.target
    if (!(target instanceof Element)) {
      return false
    }
    const option = target.closest('.v-option')
    // 只看自己選單裡的 option：本元件被放在別的元件的 option 裡時，自己的輸入框照常處理
    if (option != null && option !== target && elDropdown.value?.contains(option) == true) {
      return true
    }
    // tag 的標題與值的內容（不含內容本身：就地編輯非 custom 的值時焦點在它上面，上下鍵要照常選 option）
    const content = target.closest('.v-tag__value--content, .v-tag__title')
    return (
      content != null &&
      content !== target &&
      content.closest('.v-tags-multiselect') === dep.elApp.value
    )
  }

  /** 事件來自 tag 的值輸入框（就地編輯 custom 值）：Enter、Backspace、左右鍵由那個輸入框自己處理 */
  const isFromTagInput = (event: KeyboardEvent): boolean => {
    return event.target instanceof Element && event.target.classList.contains('v-tag__value--input')
  }

  /**
   * @param options.fromTagInput tag 輸入框的游標已到頭，把左右鍵轉過來切換 tag
   */
  const handleKeydown = async (
    event: KeyboardEvent,
    options: { fromTagInput?: boolean } = {}
  ): Promise<void> => {
    if (isFromEmbeddedContent(event)) {
      return
    }

    // 輸入法組字中的按鍵交給輸入法（macOS 的 Chrome 送真正的 key 並帶 isComposing；
    // Safari 確認選字的 Enter 在組字結束後才送，keyCode 為 229）
    if (isImeKeydown(event)) {
      return
    }

    // keyboard 關閉時只停用鍵盤操作選單與 tag（上下鍵選 option、左右鍵、Backspace、Esc）；
    // 輸入框有字時的 Enter 是送出打的字（creatable 建立 tag、custom dropdown 的值），照常處理。
    // 沒有字時不攔截 Enter，和以前一樣交給瀏覽器（例如外層表單）
    const isTextEnter = event.key == 'Enter' && elInputValue.value != ''
    if (props.keyboard == false && !isTextEnter) {
      log('method is not yet enabled because the props keyboard value is false.', 'warning')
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
            log(`click option`)
            option!.click()
            keydown.verticalIndex = -1
            elInputValue.value = ''
            log(`vertical index to initialize`)
            log(`input value reset`)
          }
        }

        if (elInputValue.value != '') {
          const newTag = {
            displayValue: true,
            value: elInputValue.value
          }

          // 同一個值（含運算子）已經有 tag 時 setTagToTags 不會再建一個，其餘照建立成功處理（清掉輸入）
          if (props.creatable == true && flow.phase.value == 'key') {
            setTagToTags(newTag)
            log(`initialize`)
            init()
          }

          // custom dropdown 選完標題（與運算子）後輸入自己的值。和既有 option 的值完全相同時請該 option 自己選取
          // （和 v-model、pushTag()、就地編輯一樣），tag 顯示 option 的內容、不算 custom
          if (flow.phase.value == 'value' && stashTag.custom == true) {
            const isOptionSelected = dep.selectOption(
              stashTag.key!,
              elInputValue.value,
              stashTag.operator
            )
            if (!isOptionSelected) {
              flow.finishTag({
                ...stashTag,
                ...newTag
              })
            }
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
          event.key == 'ArrowUp' ? keydown.verticalIndex - 1 : keydown.verticalIndex + 1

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
        moveBetweenTags(event.key == 'ArrowLeft' ? -1 : 1)
        break
      }
    }
  }
  /**
   * 左右鍵在 tag 的值之間移動：位置由編輯中的 tag（editTagId）推出，沒有在編輯就是在主輸入框（最右邊之後）。
   * 主輸入框往左是最後一個值，最後一個值往右回到主輸入框（結束編輯）；兩端循環
   */
  const moveBetweenTags = (step: -1 | 1): void => {
    const ids = getTagValueIds()
    // 主輸入框的位置是 ids.length
    const current = editTagId.value == -1 ? ids.length : ids.indexOf(editTagId.value)
    const target = (current + step + ids.length + 1) % (ids.length + 1)

    if (target == ids.length) {
      if (flow.phase.value == 'editing') {
        flow.finishEditing()
      }
      return
    }
    flow.startEdit(ids[target])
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

    if (flow.phase.value == 'editing') {
      log(`cancel editing the tag`)
      consume()
      dep.dismissDropdown()
      init()
      refocus()
      return
    }

    if (dep.isElDropdownVisible.value == true) {
      log(`close the dropdown`)
      consume()
      dep.dismissDropdown()
      keydown.verticalIndex = -1
      return
    }

    if (elInputValue.value != '' || flow.isPicking.value || dep.isORChosen.value == true) {
      log(`clear the input and the unfinished tag`)
      consume()
      init()
    }
  }

  /**
   * Backspace／Delete（輸入框沒有字時）：一次退一步，和系統選單的 Undo 相同（運算子 → 標題 → 使用者選的 OR）；
   * 編輯中的 tag（非 custom）直接刪掉；沒有可退的就刪最後一個 tag
   */
  const handleBackspace = (): void => {
    if (flow.phase.value == 'editing' && stashTag.custom == false) {
      log(`delete the tag`)
      deleteTags([editTagId.value])
      refocus()
      return
    }

    if (flow.back()) {
      return
    }

    if (tags.length == 0) {
      return
    }

    // merge 時最後一個 tag 也是最後一組的最後一個值（該組會排到最後），一次只刪它
    log(`delete the last tag`)
    deleteTags([tags[tags.length - 1].id])
  }

  return {
    handleKeydown,
    keyboardActiveOption
  }
}
