import { ref, reactive, watch, computed, provide, readonly } from 'vue'
import type { KeydownModel, AppProps, AppEmit, TagValueComponentProp } from '../types'
import type { UseAppDeps } from './types'
import { getKeydownModel } from '../models'
import { APP_INPUT_BLUR } from '../timeouts'
import useSafeTimeout from './useSafeTimeout'
import {
  appPropsKey,
  appConjunctionKey,
  appIsORChosenKey,
  appKeydownKey,
  appElInputValueKey,
  appIsEnableKey,
  appStartEditTagKey,
  appIsActiveToFalseKey,
  appEnableKey,
  appReFocusKey,
  appBlurKey,
  appNextReFocusDontInitKey,
  isActiveElementContainAppKey,
} from '../injectionKeys'

export default function useApp(props: Readonly<AppProps>, emit: AppEmit, dep: UseAppDeps) {
  // ============== REFS ================

  const elApp = ref<HTMLElement | null>(null)

  const elControls = ref<HTMLElement | null>(null)

  const elTags = ref<HTMLElement | null>(null)

  const elInput = dep.elInput

  // ============== DATA ================

  const isEnable = ref(false)

  const focusReInit = ref(true)

  const isActive = ref(false)

  const keydown: KeydownModel = reactive(getKeydownModel())

  const conjunction = ref('')

  const editTagId = dep.editTagId

  const elInputValue = dep.elInputValue

  // ============== COMPUTED ==============

  const tabindex = computed(() => {
    return props.disabled ? -1 : 0
  })

  // tag 放在輸入框上方或下方（獨立一列）
  const isTagPositionVisible = computed(() => {
    return props.tagPosition == 'top' || props.tagPosition == 'bottom'
  })

  // ============== METHODS ==============

  const setStashTag = dep.setStashTag

  const init = (where = ''): void => {
    dep.log(
      `init`,
      `app initialize${where != '' ? ', called by ' + where : ''}`
    )
    dep.log2(`reset stashTag`)
    dep.log2(`reset edit tag id`)
    dep.log2(`reset keydown index`)
    dep.log2(`reset conjunction`)
    elInputValue.value = ''
    editTagId.value = -1
    setStashTag()

    initKeydown()
    initConjunction()
  }

  const initKeydown = (): void => {
    Object.assign(keydown, getKeydownModel())
  }

  const initConjunction = (): void => {
    conjunction.value =
      props.conjunction == 'OR' || props.conjunction == 'AND'
        ? props.conjunction
        : ''
  }

  const appEnable = (): void => {
    isActive.value = true
    isEnable.value = true
  }

  // 點 tag 的值進入編輯（子元件呼叫，不直接改這些狀態）
  const startEditTag = (tag: TagValueComponentProp): void => {
    editTagId.value = tag.id
    elInputValue.value = ''
    setStashTag(tag)
    appEnable()
  }

  const focusApp = (): void => {
    if (isEnable.value == true) {
      elInput.value?.focus()
    }
  }

  const isActiveElementContainApp = (): boolean => {
    // 元件已卸載時 elApp 為 null，視為焦點不在元件內
    return elApp.value?.contains(document.activeElement) ?? false
  }

  // 卸載時自動清掉，避免失焦判斷在元件消失後才執行
  const { safeTimeout } = useSafeTimeout()

  const elAppFocus = (): void => {
    if (!props.disabled) {
      elInput.value?.focus()
      appEnable()
    }
  }

  const elInputFocus = (): void => {
    if (props.disabled) {
      dep.log(
        `InputFocus`,
        `method is not available while the app is locked`,
        `warning`
      )
      return
    }
    dep.log(`InputFocus`, `available`)
    appEnable()

    if (focusReInit.value == true) {
      init('elInputFocus()')
    } else {
      focusReInit.value = true
    }
  }

  const elInputBlur = (): void => {
    safeTimeout(() => {
      if (isActiveElementContainApp() == false) {
        dep.log(`InputBlur`, `available`)
        dep.log3(`actElm`, document.activeElement)

        isActive.value = false
        init('elInputBlur()')
      } else {
        isActive.value = true
      }
    }, APP_INPUT_BLUR)
  }

  // ============== WATCH TO EMIT ==============

  watch(
    isActive,
    (value) => {
      if (value) {
        emit('focus')
      } else {
        emit('blur')
      }
    }
  )

  // ============== PROVIDE ==============

  // 使用者在系統選單點了 OR：只列出已用過的 key，讓同一個 key 再加一個值。props 固定的 OR 不算（一律全部列出）
  const isORChosen = computed(() => conjunction.value == 'OR' && props.conjunction != 'OR')

  provide(appPropsKey, props)
  provide(appConjunctionKey, readonly(conjunction))
  provide(appIsORChosenKey, isORChosen)

  provide(appKeydownKey, readonly(keydown))
  provide(appElInputValueKey, readonly(elInputValue))

  provide(appIsEnableKey, readonly(isEnable))
  provide(appStartEditTagKey, startEditTag)
  provide(appIsActiveToFalseKey, () => {
    isActive.value = false
  })
  provide(appEnableKey, appEnable)
  provide(appReFocusKey, focusApp)
  provide(appBlurKey, elInputBlur)
  provide(appNextReFocusDontInitKey, () => {
    focusReInit.value = false
  })

  provide(isActiveElementContainAppKey, isActiveElementContainApp)

  return {
    elApp,
    elControls,
    elTags,

    isActive,
    isEnable,
    focusReInit,

    conjunction,
    isORChosen,
    keydown,
    tabindex,

    isTagPositionVisible,

    init,
    initKeydown,
    initConjunction,
    elInputFocus,
    elInputBlur,

    focusApp,
    elAppFocus,
    isActiveElementContainApp,
  }
}
