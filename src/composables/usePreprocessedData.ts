import { ref, reactive, computed, provide, readonly } from 'vue'
import type { AppProps, DropdownStatusMap } from '../types'
import {
  appDropdownStatusKey,
  appIsLockKey,
  appConsumePassTagInputBlurKey,
} from '../injectionKeys'
import createDict from '../utils/createDict'

export default function usePreprocessedData(props: Readonly<AppProps>) {
  // ================= Dropdown status ====================
  // ============== DATA ================

  const dropdownStatus: DropdownStatusMap = reactive(createDict())

  // ============== PROVIDE ==============

  provide(appDropdownStatusKey, dropdownStatus)

  // ============== COMPUTED ================
  const isAllDropdownIsDown = computed(() => {
    // const dropdownStatus = { country: { isDown: true, isAllOptionSelected: true }, country2: { isDown: false, isAllOptionSelected: false }, ... } (reactive)
    return Object.values(dropdownStatus).every((status) => status.isDown)
  })

  const isAllDropdownIsHidden = computed(() => {
    // const dropdownStatus = { country: { isDown: true, isAllOptionSelected: true }, country2: { isDown: false, isAllOptionSelected: false }, ... } (reactive)
    return Object.values(dropdownStatus).every((status) => status.isHidden)
  })

  // ================= App status ====================
  // ============== COMPUTED ================
  const appIsLock = computed(() => {
    return (
      props.disabled == true ||
      props.loading == true ||
      props.dropdownLoading == true
    )
  })

  const appIsFinish = computed(() => {
    return isAllDropdownIsDown.value == true && props.create == false
  })

  // ============== PROVIDE ==============

  provide(appIsLockKey, readonly(appIsLock))

  // ================= Tag custom edit input ====================
  // 鍵盤 Enter 選 option 時設為 true（主元件的 useKeyboard），tag 輸入框的 blur 讀到後重設
  const isPassTagInputBlur = ref(false)

  // ============== PROVIDE ==============
  provide(appConsumePassTagInputBlurKey, () => {
    const isPass = isPassTagInputBlur.value
    isPassTagInputBlur.value = false
    return isPass
  })


  return {
    dropdownStatus,
    isAllDropdownIsDown,
    isAllDropdownIsHidden,
    isPassTagInputBlur,

    appIsLock,
    appIsFinish,
  }
}
