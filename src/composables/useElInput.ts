import { ref, computed, provide, readonly, watch } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseElInputDeps } from './types'
import { getPlaceholdersModel } from '../models'
import { appPlaceholdersKey } from '../injectionKeys'

export default function useElInput(props: Readonly<AppProps>, emit: AppEmit, dep: UseElInputDeps) {
  // ============== REFS ================

  const elInput = ref<HTMLInputElement | null>(null)

  // ============== REFS DATA ================

  const elInputValue = ref('')

  // ============== DATA ================

  const tags = dep.tags

  const stashTag = dep.stashTag

  // ============== COMPUTED ==============

  const placeholders = computed(() => {
    return getPlaceholdersModel(props.placeholders)
  })

  const appIsLock = dep.appIsLock
  const appIsFinish = dep.appIsFinish
  const elInputDisabled = computed(() => {
    return appIsLock.value == true || appIsFinish.value == true || (props.search == false && props.create == false)
  })

  const elInputMaxlength = computed(() => {
    // 運算子還沒選時不能輸入（輸入值要等運算子確定）
    return elInputDisabled.value == true ||
      (stashTag.key != null && (stashTag.custom == false || stashTag.operator == null))
      ? 0
      : 99
  })

  // 刪除 tag 是 delete 留洞，tags.length 不會變小，要看還有沒有實際的 tag
  const hasTags = computed(() => tags.some((tag) => tag !== undefined))

  const isAllDropdownIsDown = dep.isAllDropdownIsDown
  const elInputPlaceholder = computed(() => {
    if (props.placeholder != '' && !stashTag.key) {
      return props.placeholder
    }

    const { initial, loading, selectDown, finish } = placeholders.value

    if (props.loading == true) return loading
    if (appIsFinish.value == true) return finish

    if (!hasTags.value && !stashTag.key) {
      return initial
    }

    if (isAllDropdownIsDown.value == true) {
      return selectDown
    }
    return ''
  })

  // ============== PROVIDE ==============

  provide(appPlaceholdersKey, readonly(placeholders))

  // ============== EMIT ==============

  watch(elInputValue, (value) => {
    emit('input-value', value)
  })

  return {
    elInput,
    elInputValue,
    elInputMaxlength,
    elInputPlaceholder,
  }
}
