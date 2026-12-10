import { reactive, computed } from 'vue'
import type { AppProps, DropdownStatusMap } from '../types'
import createDict from '../utils/createDict'

export default function usePreprocessedData(props: Readonly<AppProps>) {
  // ================= Dropdown status ====================
  // ============== DATA ================

  const dropdownStatus: DropdownStatusMap = reactive(createDict())

  // ============== COMPUTED ================
  // 還沒有任何 dropdown（純 tags-input、選項還沒從 API 載入）不算選完：
  // 否則 placeholder 顯示 selectDone、status 送 select-done；creatable 為 false 時還會鎖住輸入框、顯示 finish
  const isAllDropdownDone = computed(() => {
    // const dropdownStatus = { country: { isDone: true, isAllOptionSelected: true }, country2: { isDone: false, isAllOptionSelected: false }, ... } (reactive)
    const statuses = Object.values(dropdownStatus)
    return statuses.length > 0 && statuses.every((status) => status.isDone)
  })

  const isAllDropdownHidden = computed(() => {
    // const dropdownStatus = { country: { isDone: true, isAllOptionSelected: true }, country2: { isDone: false, isAllOptionSelected: false }, ... } (reactive)
    return Object.values(dropdownStatus).every((status) => status.isHidden)
  })

  // ================= App status ====================
  // ============== COMPUTED ================
  const appIsLock = computed(() => {
    return props.disabled == true || props.loading == true || props.dropdownLoading == true
  })

  const appIsFinish = computed(() => {
    return isAllDropdownDone.value == true && props.creatable == false
  })

  return {
    dropdownStatus,
    isAllDropdownDone,
    isAllDropdownHidden,

    appIsLock,
    appIsFinish
  }
}
