import { computed } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseClearableDeps } from './types'

export default function useClearable(
  props: Readonly<AppProps>,
  emit: AppEmit,
  dep: UseClearableDeps
) {
  // ============== DATA ================

  const tagsGroupByTitle = dep.tagsGroupByTitle

  const elInputValue = dep.elInputValue

  const isEditMode = dep.isEditMode

  // ============== COMPUTED ==============

  const isClearableVisible = computed(() => {
    if (props.clearable == false || isEditMode.value == true) {
      return false
    }

    return elInputValue.value != '' || tagsGroupByTitle.value.length >= 1
  })

  const init = dep.init
  const clearTags = dep.clearTags

  // 清除鈕是使用者的操作：停用、載入中（loading、dropdown-loading）時和 tag 的刪除鈕一樣不能清。
  // 程式要清空用 expose 的 clearTags()，不受限制
  const clear = (): void => {
    if (dep.appIsLock.value) {
      dep.log(`clear`, `method is not available while the app is locked`, `warning`)
      return
    }
    clearTags()
    init()

    emit('clear')
  }

  return {
    isClearableVisible,
    clear
  }
}
