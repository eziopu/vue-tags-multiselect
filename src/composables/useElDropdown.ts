import { ref, computed, watch } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseElDropdownDeps } from './types'
import useDropdownPosition from './useDropdownPosition'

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


  // ============== REFS ================

  /** 捲動層（role="listbox"）：鍵盤高亮與捲動用 */
  const elDropdown = ref<HTMLElement | null>(null)

  // 選單放在哪裡（元件裡或 top layer）與定位
  const position = useDropdownPosition({
    isVisible: isElDropdownVisible,
    editTagId,
    elApp: dep.elApp,
    elControls: dep.elControls,
  })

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
    elDropdownLayer: position.elLayer,
    dropdownLayerStyle: position.layerStyle,
    dropdownLayerClass: position.layerClass,
    dropdownLayerPopover: position.layerPopover,
    controlsStyle: position.controlsStyle,
    appStyle: position.appStyle,
    closeDropdownLayer: position.closeLayer,

    isElDropdownVisible,
    dismissDropdown,
    reopenDropdown,
  }
}
