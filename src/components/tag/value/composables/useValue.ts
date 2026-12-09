import { ref, computed, watch, nextTick } from 'vue'
import { TAG_INPUT_FOCUS } from '../../../../timeouts'
import useSafeTimeout from '../../../../composables/useSafeTimeout'

import { injectAppContext } from '../../../../composables/appContext'
import type { TagValueProps, UseValueDeps } from './types'
import isInsideInteractive from '../../../../utils/isInsideInteractive'

export default function useValue(props: Readonly<TagValueProps>, dep: UseValueDeps) {
  // props.tag 不能先存成變數：merge 時 tag 物件每次重算都是新的，存起來會讀到舊的 tag
  // ============== REF ================

  const elInput = dep.elInput

  const elTagValueContent = ref<HTMLElement | null>(null)

  // ============== DATA ================

  const inputValue = dep.inputValue

  // ============== INJECT ================

  const app = injectAppContext('v-tag')
  const appProps = app.props
  const appState = app.state

  // ============== COMPUTED ==============

  const isEditVisible = computed(() => {
    // 例外狀況
    if (
      appProps.disabled == false &&
      appProps.loading == false &&
      appProps.dropdownLoading == true
    ) {
      return true
    }
    return !appState.isLock
  })

  const editMyself = computed(() => {
    return appState.editTagId == props.tag.id
  })

  const editByInput = computed(() => {
    return props.tag.custom == true && editMyself.value == true
  })

  // ============== WATCH ==============

  const { safeTimeout } = useSafeTimeout()

  watch(editMyself, async (value) => {
    if (value == false) {
      return
    }
    if (props.tag.custom == true) {
      inputValue.value = props.tag.value ?? ''
      await nextTick()
      safeTimeout(() => {
        elInput.value?.focus()
      }, TAG_INPUT_FOCUS)
    } else {
      await nextTick()
      elTagValueContent.value?.focus()
    }
  })

  watch(
    () => props.tag.value,
    (value: string | null) => {
      inputValue.value = value ?? ''
    },
    { immediate: true }
  )

  // ============== METHODS ==============

  const handleClick = (event: Event) => {
    // 點到 tag 內容裡的按鈕、連結、輸入框等（option 的內容渲染過來的）：交給該元素處理，不進入編輯，也不擋預設行為
    if (isInsideInteractive(event.target, elTagValueContent.value)) return
    event.preventDefault()
    if (isEditVisible.value == false) return

    if (editMyself.value == false) {
      app.actions.startEdit(props.tag.id)
    }
  }

  // 每次都從 appState 讀：placeholders prop 改變時是新的物件，存起來會一直顯示舊文字
  const tagValueRepeatText = computed(() => appState.placeholders.tagValueRepeat)

  return {
    appProps,
    tagValueRepeatText,
    isEditVisible,
    inputValue,
    elTagValueContent,
    editByInput,
    editMyself,

    handleClick
  }
}
