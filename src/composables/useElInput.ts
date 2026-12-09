import { ref, computed, watch } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseElInputDeps } from './types'
import { getPlaceholdersModel } from '../models'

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

  // 現在不能在主輸入框打字時設 readonly：仍可聚焦、按鍵照常處理（Enter、Backspace、方向鍵），
  // 螢幕閱讀器與手機鍵盤也知道不能輸入。打字沒有字數上限（v-model、pushTag() 本來就不受限）
  const elInputReadonly = computed(() => {
    if (elInputDisabled.value == true) return true
    if (stashTag.key == null) return false
    // 運算子還沒選時不能輸入（輸入值要等運算子確定）
    if (stashTag.operator == null) return true
    // 選完標題後：custom 可輸入自己的值；有開 search 時可搜尋這個 dropdown 的值
    return !(stashTag.custom == true || props.searchable == true)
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
    placeholders,
    elInput,
    elInputValue,
    elInputReadonly,
    elInputPlaceholder
  }
}
