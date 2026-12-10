import { ref, reactive, watch, computed } from 'vue'
import type { KeydownModel, AppProps, AppEmit, ConjunctionMode } from '../types'
import type { UseAppDeps } from './types'
import { getKeydownModel } from '../models'
import { APP_INPUT_BLUR } from '../timeouts'
import useSafeTimeout from './useSafeTimeout'

export default function useApp(props: Readonly<AppProps>, emit: AppEmit, dep: UseAppDeps) {
  // ============== REFS ================

  const elApp = ref<HTMLElement | null>(null)

  const elControls = ref<HTMLElement | null>(null)

  const elTags = ref<HTMLElement | null>(null)

  const elInput = dep.elInput

  // ============== DATA ================

  const isEnable = ref(false)

  const isActive = ref(false)

  const keydown: KeydownModel = reactive(getKeydownModel())

  // props 的 conjunction 隨時生效（外部控制）；元件只記「使用者在系統選單點了 OR」，用一次就清掉。
  // 1.x 的空字串與 null 都是預設
  const propConjunction = computed<'OR' | 'AND' | null>(() =>
    props.conjunction == 'OR' || props.conjunction == 'AND' ? props.conjunction : null
  )
  const isORPicked = ref(false)

  /**
   * 使用者在系統選單點了 OR：只列出已用過的 key，讓同一個 key 再加一個值。props 有設定時不算（以 props 為準）。
   * 寫入只改「點了 OR」這件事（useFlow 的 chooseOR／leaveOR）
   */
  const isORChosen = computed<boolean>({
    get: () => propConjunction.value == null && isORPicked.value,
    set: (value) => {
      isORPicked.value = value
    }
  })

  const conjunction = computed<ConjunctionMode>(
    () => propConjunction.value ?? (isORChosen.value ? 'OR' : '')
  )

  // 改了 props 就重來：之前點的 OR 不留到下一次變回預設時
  watch(propConjunction, () => {
    isORPicked.value = false
  })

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
    dep.log(`init`, `app initialize${where != '' ? ', called by ' + where : ''}`)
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
    isORPicked.value = false
  }

  const appEnable = (): void => {
    isActive.value = true
    isEnable.value = true
  }

  // refocus({ keepState: true }) 進行中：這次主輸入框的 focus 事件不重設狀態
  let refocusKeepsState = false

  /**
   * 程式把焦點移回主輸入框（選了 option、Undo、OR、運算子、刪除 tag 之後）。使用者還沒操作過元件時不搶焦點；
   * 停用時也不移（`pushTag({ force: true })` 在停用時仍會新增 tag，焦點不能因此進到停用的元件）。
   * 主輸入框的 focus 事件會重設進行中的狀態（暫存 tag、編輯、OR），keepState 時這一次不重設。
   * keepState 只在 focus() 這個同步呼叫內有效：焦點本來就在主輸入框時沒有 focus 事件，也不會留到之後別次的 focus
   */
  const refocus = ({ keepState = false }: { keepState?: boolean } = {}): void => {
    if (isEnable.value == false || props.disabled == true) {
      return
    }
    refocusKeepsState = keepState
    try {
      elInput.value?.focus()
    } finally {
      refocusKeepsState = false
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
      dep.log(`InputFocus`, `method is not available while the app is locked`, `warning`)
      return
    }
    dep.log(`InputFocus`, `available`)
    appEnable()

    if (refocusKeepsState == false) {
      init('elInputFocus()')
    }
  }

  const elInputBlur = (): void => {
    const editingAtBlur = editTagId.value
    safeTimeout(() => {
      // 失焦之後才開始編輯 tag（按住 tag 的值一陣子才放開：按下時這裡就失焦，放開才進入編輯，
      // tag 的輸入框要再過一下才拿到焦點）：之後的失焦由那個輸入框處理，這裡不能把剛開始的編輯結束掉
      if (editTagId.value != -1 && editTagId.value != editingAtBlur) {
        return
      }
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

  // 被程式停用：收掉進行中的狀態（暫存 tag、編輯中的 tag、OR、輸入的字），不移焦點。
  // loading／dropdown-loading 是請求進行中的暫時鎖定，保留進行中的狀態，結束後接著選
  watch(
    () => props.disabled,
    (value) => {
      if (value) {
        init('props.disabled')
      }
    }
  )

  // ============== WATCH TO EMIT ==============

  watch(isActive, (value) => {
    if (value) {
      emit('focus')
    } else {
      emit('blur')
    }
  })

  return {
    elApp,
    elControls,
    elTags,

    isActive,
    isEnable,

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

    appEnable,
    refocus,
    elAppFocus,
    isActiveElementContainApp
  }
}
