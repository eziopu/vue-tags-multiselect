import { ref, reactive, computed, watch, nextTick } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseElDropdownDeps } from './types'

export default function useElDropdown(props: Readonly<AppProps>, emit: AppEmit, dep: UseElDropdownDeps) {
  // ============== DATA ================

  const appIsActive = dep.isActive

  const editTagId = dep.editTagId

  const stashTag = dep.stashTag

  const dropdownStatus = dep.dropdownStatus

  // ============== COMPUTED ==============

  const isAllDropdownIsDown = dep.isAllDropdownIsDown
  const isAllDropdownIsHidden = dep.isAllDropdownIsHidden

  const isUndoOptionVisible = dep.isUndoOptionVisible
  const isORConjunctionOptionVisible = dep.isORConjunctionOptionVisible

  const isAllOptionIsHidden = computed(() => {
    if (
      isORConjunctionOptionVisible.value == true ||
      isUndoOptionVisible.value == true
    ) {
      return false
    }
    return isAllDropdownIsHidden.value
  })


  // 使用者按 Esc 關掉選單（WAI-ARIA combobox）：打字、上下鍵、點元件、開始編輯 tag 或失焦後才再打開
  const isDismissed = ref(false)

  const dismissDropdown = (): void => {
    isDismissed.value = true
  }

  const reopenDropdown = (): void => {
    isDismissed.value = false
  }

  watch(appIsActive, (value) => {
    if (value == false) {
      reopenDropdown()
    }
  })

  watch(editTagId, (value) => {
    if (value != -1) {
      reopenDropdown()
    }
  })

  const isElDropdownVisible = computed(() => {
    if (isDismissed.value == true) {
      return false
    }

    if (editTagId.value != -1) {
      if (stashTag.key == null) {
        return false
      }
      const status = dropdownStatus[stashTag.key]
      if (status == undefined) {
        return false
      } else {
        return status.isAllOptionSelected == true ? false : true
      }
    }

    if (isAllOptionIsHidden.value == true) {
      return false
    }

    if (isAllDropdownIsDown.value == true) {
      return false
    }

    return props.disabled == false && appIsActive.value == true
  })


  // == elDropdownStyle ==============
  // ============== REFS ================

  const elDropdown = ref<HTMLElement | null>(null)

  const elApp = dep.elApp

  const elControls = dep.elControls

  // ============== DATA ================

  // 接在輸入框下方時用 inset-inline-start（RTL 時靠右）；接在編輯中的 tag 下方時用量到的實際位置（left）
  const elDropdownStyle = reactive({
    top: '100%',
    insetInlineStart: '0px',
    left: ''
  })

  // 平常接在輸入框正下方：用百分比，不在掛載時量高度（放在一開始隱藏的 modal／分頁裡會量到 0，
  // 選單就蓋住輸入框）。編輯 tag 時才量位置，讓選單出現在該 tag 下方
  const placeUnderInput = (): void => {
    elDropdownStyle.insetInlineStart = '0px'
    elDropdownStyle.left = ''
    elDropdownStyle.top = '100%'
  }

  watch(editTagId, async (value: number) => {
    if (value == -1) {
      placeUnderInput()
      return
    }

    await nextTick()
    // 等待期間元件可能已卸載
    if (elControls.value == null || elApp.value == null) {
      return
    }

    const editTag = isElDropdownVisible.value
      ? elApp.value.querySelector('.v-tags-multiselect__tags .v-tag.editing .v-tag__value.editing')
      : null
    if (editTag == null) {
      placeUnderInput()
      return
    }

    const elControlsRect = elControls.value.getBoundingClientRect()
    const elTagRect = editTag.getBoundingClientRect()
    elDropdownStyle.insetInlineStart = ''
    elDropdownStyle.left = `${elTagRect.left - elControlsRect.left || 0}px`
    elDropdownStyle.top = `${elTagRect.bottom - elControlsRect.top || 0}px`
  }, { immediate: true })

  watch(isElDropdownVisible, (value) => {
    emit('visible-change', value)
  })

  // 選單（捲動層）重新打開、或換了一批選項（選了標題／運算子、輸入搜尋字）時從頭顯示，不停在上次捲到的位置
  watch(
    () => [isElDropdownVisible.value, stashTag.key, stashTag.operator, dep.elInputValue.value],
    () => {
      if (elDropdown.value != null) {
        elDropdown.value.scrollTop = 0
      }
    },
    { flush: 'post' }
  )

  return {
    elDropdown,
    elDropdownStyle,

    isElDropdownVisible,
    dismissDropdown,
    reopenDropdown,
  }
}
