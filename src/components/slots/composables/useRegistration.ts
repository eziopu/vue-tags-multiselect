import { ref, computed, watch, watchEffect, onBeforeUnmount } from 'vue'

import type { VOptionPropsType } from '../../../types'
import { injectAppContext } from '../../../composables/appContext'
import { injectDropdownContext } from './dropdownContext'
import type { UseRegistrationDeps } from './types'

/**
 * option 註冊到所屬 dropdown 的 optionStatus（只寫自己這一筆），並偵測重複 option。
 * 註冊名稱是「value_innerHTML」：innerHTML 要掛載後才有，value 也可能改變，所以名稱變了就重新註冊。
 */
export default function useRegistration(
  props: Readonly<VOptionPropsType>,
  dep: UseRegistrationDeps
) {
  // ============== INJECT ================

  const app = injectAppContext('v-tag-option')
  const dropdown = injectDropdownContext()
  const dropdownProps = dropdown.props
  const dropdownOptionStatus = dropdown.optionStatus
  const { log, log2 } = app.logger

  // ============== DATA ================

  const isDuplicateOption = ref(false)

  // 目前由這個 option 註冊、之後要負責刪掉的名稱
  const ownedName = ref<string | null>(null)

  // 標題 option 以所屬 dropdown 的 value 註冊
  const value = computed(() => (props.title ? dropdownProps.value : props.value))

  const registrationName = computed(() => {
    if (dropdownProps.system == true || dep.innerHTML.value == null) {
      return null
    }
    return `${value.value}_${dep.innerHTML.value}`
  })

  // ============== METHODS ================

  const unregister = (): void => {
    if (ownedName.value != null) {
      delete dropdownOptionStatus[ownedName.value]
      ownedName.value = null
    }
  }

  const register = (name: string | null): void => {
    unregister()
    isDuplicateOption.value = false
    if (name == null) {
      return
    }

    if (dropdownOptionStatus[name] != undefined) {
      isDuplicateOption.value = true
      log(
        `option register`,
        `Duplicate ${props.title ? 'title' : ''} options! last option will be forced to be hidden.`,
        `error`
      )
      log2(`dropdown key:${dropdownProps.value}`)
      log2(`value:${value.value}`)
      return
    }

    dropdownOptionStatus[name] = {
      value: value.value,
      valueElm: dep.innerHTML.value,
      displayValue: props.displayValue,
      isTitle: props.title,
      isHidden: false,
      isSearchMatched: false,
      isDisabled: dep.isDisabled.value
    }
    ownedName.value = name
  }

  // ============== WATCH ================

  // 註冊名稱要等 option 掛載、讀到內容才有，所以實際註冊都在掛載後。等所有元件更新完（post）才寫：
  // 預設的 pre 會在 dropdown 更新之後逐一寫入，每寫一個就把 dropdown 再排進同一輪更新，
  // 一個 dropdown 有上百個 option 時超過 Vue 的遞迴上限，更新中斷（之後的 option 沒註冊、搜尋結果錯）
  watch(registrationName, register, { immediate: true, flush: 'post' })

  watchEffect(() => {
    const status = ownedName.value != null ? dropdownOptionStatus[ownedName.value] : undefined
    if (status == undefined) {
      return
    }
    status.displayValue = props.displayValue
    status.isHidden = dep.isHidden.value
    status.isSearchMatched = dep.isSearchMatched.value
    status.isDisabled = dep.isDisabled.value
  })

  onBeforeUnmount(unregister)

  // ============== OPTION REGISTRY ================
  // 讓主元件能直接請這個 option 選取（pushTag()、tag 輸入框按 Enter 對到既有 option）

  if (dropdownProps.system != true) {
    const unregisterHandle = app.actions.registerOption({
      key: () => dropdownProps.value,
      value: () => props.value,
      isTitle: () => props.title,
      isUsable: () => !isDuplicateOption.value,
      select: (operator) => dep.selectOption(undefined, operator),
      content: dep.content
    })
    onBeforeUnmount(unregisterHandle)
  }

  return { isDuplicateOption }
}
