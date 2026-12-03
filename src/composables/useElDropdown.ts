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


  const isElDropdownVisible = computed(() => {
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

  const elDropdownStyle = reactive({
    top: '0px',
    left: '0px'
  })

  watch(editTagId, async (value: number) => {
    await nextTick()
    // 等待期間元件可能已卸載（例如掛載後同一個 tick 就被關掉）
    if (elControls.value == null || elApp.value == null) {
      return
    }

    const elControlsRect = elControls.value.getBoundingClientRect()
    let topOffset = elControlsRect.height || 0
    let leftOffset = 0

    if (value != -1 && isElDropdownVisible.value != false) {
      const editTag = elApp.value.querySelector(
        '.v-tags-multiselect__tags .v-tag.editing .v-tag__value.editing'
      )

      if (editTag != undefined) {
        const elTagRect = editTag.getBoundingClientRect()

        // left
        const elControlsLeft = elControlsRect.left || 0
        const elEditLeft = elTagRect.left || 0
        leftOffset = elEditLeft - elControlsLeft || 0

        // top
        const elControlsTop = elControlsRect.top || 0
        const elEditBottom = elTagRect.bottom || 0
        topOffset = elEditBottom - elControlsTop || 0
      }
    }

    elDropdownStyle.left = `${leftOffset}px`
    elDropdownStyle.top = `${topOffset}px`
  }, { immediate: true })

  watch(isElDropdownVisible, (value) => {
    emit('visible-change', value)
  })

  return {
    elDropdown,
    elDropdownStyle,

    isElDropdownVisible,
  }
}
