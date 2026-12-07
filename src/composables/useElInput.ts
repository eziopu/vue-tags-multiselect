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
    return (
      appIsLock.value == true ||
      appIsFinish.value == true ||
      (props.searchable == false && props.creatable == false)
    )
  })

  const elInputMaxlength = computed(() => {
    if (elInputDisabled.value == true) return 0
    if (stashTag.key == null) return 99
    // 運算子還沒選時不能輸入（輸入值要等運算子確定）
    if (stashTag.operator == null) return 0
    // 選完標題後：custom 可輸入自己的值；有開 search 時可搜尋這個 dropdown 的值
    return stashTag.custom == true || props.searchable == true ? 99 : 0
  })

  const isAllDropdownIsDown = dep.isAllDropdownIsDown
  const elInputPlaceholder = computed(() => {
    if (props.placeholder != '' && !stashTag.key) {
      return props.placeholder
    }

    const { initial, loading, selectDone, finish } = placeholders.value

    if (props.loading == true) return loading
    if (appIsFinish.value == true) return finish

    if (tags.length == 0 && !stashTag.key) {
      return initial
    }

    if (isAllDropdownIsDown.value == true) {
      return selectDone
    }
    return ''
  })

  // ============== PROVIDE ==============

  provide(appPlaceholdersKey, readonly(placeholders))

  // 選了標題就清掉輸入框：剛才用來找標題的字不能拿去搜尋這個 dropdown 的值（鍵盤 Enter 選標題時也會清）
  watch(
    () => stashTag.key,
    (key) => {
      if (key != null) {
        elInputValue.value = ''
      }
    }
  )

  // ============== EMIT ==============

  watch(elInputValue, (value) => {
    emit('input-value', value)
  })

  return {
    elInput,
    elInputValue,
    elInputMaxlength,
    elInputPlaceholder
  }
}
