import { ref, computed } from 'vue'
import type { TagModel, VTagsMultiselectExpose } from '../types'
import type { UseExposeDeps } from './types'

export default function useExpose(dep: UseExposeDeps) {
  const init = dep.init
  const isActive = dep.isActive

  // 焦點真的移進輸入框（disabled 時不動），與使用者點擊相同
  const focus = (): void => {
    dep.elAppFocus()
  }

  // 焦點在元件內（主輸入框或編輯中的 tag 輸入框）就移走，再關閉選單
  const blur = (): void => {
    if (dep.isActiveElementContainApp()) {
      ;(document.activeElement as HTMLElement).blur()
    }
    isActive.value = false
    init('expose blur()')
  }

  const elInputValue = dep.elInputValue
  const clearInput = (): void => {
    elInputValue.value = ''
  }

  const tags: TagModel[] = dep.tags
  const clearTags = (): void => {
    tags.splice(0, tags.length)
  }

  const rerenderCount = ref(0)
  const initialize = (): void => {
    init('expose initialize()')
    clearTags()
    rerenderCount.value += 1
  }

  const elAppKeyForRerender = computed(() => {
    return `elApp${rerenderCount.value}`
  })

  const pushTag = dep.pushTag

  const exposed: VTagsMultiselectExpose = {
    initialize,
    focus,
    blur,
    clearInput,
    clearTags,
    pushTag
  }

  return {
    elAppKeyForRerender,
    exposed
  }
}
