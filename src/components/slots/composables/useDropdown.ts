import {
  ref,
  shallowRef,
  reactive,
  readonly,
  watch,
  watchEffect,
  computed,
  provide,
  markRaw,
  onBeforeUnmount
} from 'vue'
import type { DeepReadonly } from 'vue'

import clearHTML from '../../../utils/clearHTML'
import useDomVersion from '../../../composables/useDomVersion'
import normalizeOperators from '../../../utils/operators'
import createDict from '../../../utils/createDict'
import { DEFAULT_OPERATOR } from '../../../models'

import type { DropdownStatusEntry, OptionStatusMap, VDropdownPropsType } from '../../../types'

// v-dropdown.vue 與 data mode（data-dropdowns.vue）自己綁的 class，不是使用者給的，不能帶到 tag 上
const CLASS_BLACKLIST = new Set([
  'v-dropdown',
  'data-dropdown',
  'no-title',
  'display-all',
  'disabled',
  'divided',
  'selecting',
  'editing',
  'hidden',
  'hover'
])

import { dropdownContextKey } from '../../../injectionKeys'
import { injectAppContext } from '../../../composables/appContext'
import type { DropdownState } from '../../../injectionKeys'
import { selectedSignature } from './dropdownContext'

export default function useDropdown(props: Readonly<VDropdownPropsType>) {
  // ============== DATA ================

  const optionStatus: OptionStatusMap = reactive(createDict())

  // ============== REFS ================

  const elDropdown = ref<HTMLElement | null>(null)

  // ============== INJECT DATA ================

  const app = injectAppContext('v-tag-dropdown')
  const appState = app.state

  // ============== COMPUTED ================

  const operators = computed(() => normalizeOperators(props.operators))

  // 有多個運算子時，同一個值可以搭配不同運算子重複使用，跟 custom 一樣不會「選完」
  const isOpenEnded = computed(() => props.custom == true || operators.value.length > 1)

  // 標題 HTML、option 的內容與使用者綁的 class 從 DOM 讀；掛載後改變（切換語系、綁定的 class）靠這兩個計數觸發重算。
  // 不改成等 option 註冊：`selected` option 在自己的 onMounted 就選取，那時標題 option 可能還沒註冊
  // 內容：整個 dropdown 一個 observer，option 共用（provide 給 option）。dropdown 與 option 元素自己的屬性
  // （hover、hidden、selecting 等 class、aria-*）是元件狀態不是內容，不算，否則滑鼠移動就讓所有 option 重讀 innerHTML
  const contentVersion = useDomVersion(
    elDropdown,
    { attributes: true, childList: true, subtree: true, characterData: true },
    (mutations) =>
      mutations.some((mutation) => {
        if (mutation.type !== 'attributes') return true
        const target = mutation.target as Element
        return target !== elDropdown.value && !target.classList.contains('v-option')
      })
  )
  // dropdown 自己的 class（使用者綁的 class 會帶到新 tag 上）
  const classVersion = useDomVersion(elDropdown, { attributes: true, attributeFilter: ['class'] })

  const getTitleInnerHTML = computed(() => {
    void contentVersion.value
    if (elDropdown.value == null) {
      return null
    }
    const result = [...elDropdown.value.children].find((vnode) => {
      return [...vnode.classList].includes('title')
    })
    return result != undefined ? clearHTML(result.innerHTML) : null
  })

  const hasVNodeTitle = computed(() => {
    return getTitleInnerHTML.value != null
  })

  const isSelecting = computed(() => {
    return appState.stashTag.key == props.value
  })

  const isChildEditing = computed(() => {
    if (appState.stashTag.key == props.value && appState.editTagId != -1) {
      return true
    }
    return false
  })

  const isHidden = computed(() => {
    if (props.system == true) {
      return isHiddenBySystem()
    }

    if (props.hidden == true || (appState.editTagId == -1 && isDone.value == true)) {
      return true
    }

    if (appState.editTagId != -1) {
      if (isChildEditing.value == false) {
        return true
      }
      if (isAllOptionSelected.value == false && isChildEditing.value == true) {
        return false
      }
    }

    if (isAllOptionHidden.value == true) {
      return true
    }

    if (isAllOptionSelected.value == true) {
      if (hasVNodeTitle.value == false || isChildEditing.value == true) {
        return true
      }
      if (appState.conjunction != 'OR' && isOpenEnded.value != true) {
        return true
      }
    }

    return false
  })

  const myDisplayAll = computed(() => {
    if (hasVNodeTitle.value == false) {
      return true
    } else {
      return props.displayAll
    }
  })

  // 使用者加在 dropdown 上的 class（新 tag 會帶上）。內容沒變就沿用舊陣列，
  // 避免 DOM 每次變動（option 的 hover 等）都讓依賴它的 watchEffect 重跑
  const classList = computed<string[]>((oldValue) => {
    void classVersion.value
    if (elDropdown.value == null) return []
    const list = [...elDropdown.value.classList].filter((x) => !CLASS_BLACKLIST.has(x))
    return oldValue != undefined && oldValue.join(' ') === list.join(' ') ? oldValue : list
  })

  // == System hidden ==============

  const isHiddenBySystem = (): boolean => {
    return !(appState.isUndoOptionVisible || appState.isORConjunctionOptionVisible)
  }

  // == isDone ==============

  // 已註冊的值 option（不含標題）的內容。只讀內容欄位，選取／隱藏／搜尋狀態改變時不重算
  const valueOptions = computed(() =>
    Object.values(optionStatus)
      .filter((option) => !option.isTitle)
      .map((option) => ({
        value: option.value,
        valueElm: option.valueElm,
        displayValue: option.displayValue
      }))
  )

  // 依 tag 判斷（與 option 的 isSelected 同一個條件），不讀各 option 寫回的狀態：
  // 每個 option 的 isHidden 都會讀 isDone，若它依賴 option 逐一寫回的狀態，大量 option 時會變成 O(N²)
  const selectedValuesOf = (operator: string): Set<string | null> =>
    new Set(
      appState.tags
        .filter((tag) => tag.key == props.value && (tag.operator ?? DEFAULT_OPERATOR) == operator)
        .map((tag) => tag.value)
    )

  // option 判斷自己有沒有被選（運算子＋值）時查這兩個，每個 dropdown 掃一次 tag 就好：
  // 各 option 自己掃全部 tag 是 option 數 × tag 數（上千個 option、外部設上百個 tag 時明顯變慢）。
  // markRaw：放進 readonly 的 state 也不包成 proxy，has() 直接查
  const selectedTags = computed(() => {
    const signatures = new Set<string>()
    for (const tag of appState.tags) {
      if (tag.key == props.value) {
        signatures.add(selectedSignature(tag.operator ?? DEFAULT_OPERATOR, tag.value))
      }
    }
    return markRaw(signatures)
  })

  const isKeyUsed = computed(() => appState.tags.some((tag) => tag.key == props.value))

  const isAllOptionSelected = computed(() => {
    const operator =
      appState.stashTag.key == props.value && appState.stashTag.operator != null
        ? appState.stashTag.operator
        : operators.value[0].value
    const selected = selectedValuesOf(operator)
    return valueOptions.value.every((option) => selected.has(option.value))
  })

  // 使用者還能從這個 dropdown 再加一個值（系統選單的 OR 依此判斷要不要出現）：沒設 hidden／disabled、標題沒停用，
  // 而且還有沒選過、沒停用的值。custom 可自行輸入，一律算；多個運算子時同一個值還能配別的運算子，只看有沒有沒停用的值
  const isSelectable = computed(() => {
    if (props.hidden == true || props.disabled == true) {
      return false
    }
    const options = Object.values(optionStatus)
    if (options.some((option) => option.isTitle && option.isDisabled)) {
      return false
    }
    if (props.custom == true) {
      return true
    }
    const selected =
      operators.value.length > 1
        ? new Set<string | null>()
        : selectedValuesOf(operators.value[0].value)
    return options.some(
      (option) => !option.isTitle && !option.isDisabled && !selected.has(option.value)
    )
  })

  // 以下兩個只有 dropdown 自己（與標題 option）讀，分開算，互不觸發
  const isAllOptionHidden = computed(() =>
    Object.values(optionStatus).every((option) => option.isHidden)
  )

  const isAnyOptionSearchMatched = computed(() =>
    Object.values(optionStatus).some((option) => option.isSearchMatched)
  )

  const isDone = computed(() => {
    // AND 模式下 key 只能用一次，custom／多運算子的 dropdown 也一樣，要先於 isOpenEnded 判斷
    if (appState.conjunction == 'AND' && app.actions.isDuplicateTagByKey(props.value) == true) {
      return true
    }

    if (isOpenEnded.value == true) {
      return false
    }

    return isAllOptionSelected.value
  })

  // == dropdownStatus 註冊 ==============
  // 以 value 為 key 寫進主元件的 dropdownStatus（只寫自己這一筆）；沒有 value（例如系統 dropdown）不註冊。
  // value 可能在掛載後改變，所以跟著 value 搬家，而不是只在 setup 時註冊一次。
  // 同 value 的 dropdown 只有先註冊的那個寫入（後來的印警告、不寫），卸載時也只刪自己註冊的那筆；
  // 先註冊的卸載後，由還在的那個接手

  const appDropdownStatus = app.dropdownStatus
  const { log, log2 } = app.logger

  // 自己註冊的那筆；沒註冊（沒有 value、或同 value 已被別的 dropdown 註冊）時為 null
  const ownStatus = shallowRef<DropdownStatusEntry | null>(null)

  const registerStatus = (key: string): void => {
    if (appDropdownStatus[key] != undefined) {
      log(
        `dropdown register`,
        `Duplicate dropdown value! only the first one is used for v-model and status.`,
        `warning`
      )
      log2(`dropdown value:${key}`)
      return
    }
    appDropdownStatus[key] = {
      isAllOptionSelected: false,
      isDone: false,
      isSelectable: false,
      values: [],
      titleElm: null,
      classList: [],
      custom: props.custom,
      options: createDict(),
      operators: operators.value
    }
    // 讀回 reactive 版本，之後用它判斷那筆還是不是自己的
    ownStatus.value = appDropdownStatus[key]
  }

  const unregisterStatus = (key: string): void => {
    if (ownStatus.value != null && appDropdownStatus[key] === ownStatus.value) {
      delete appDropdownStatus[key]
    }
    ownStatus.value = null
  }

  watch(
    () => props.value,
    (value, oldValue) => {
      if (oldValue) unregisterStatus(oldValue)
      if (value) registerStatus(value)
    },
    { immediate: true }
  )

  // 同 value、先註冊的 dropdown 卸載（或改了 value）後接手
  watch(
    () => (props.value ? appDropdownStatus[props.value] : undefined),
    (status) => {
      if (status == undefined && props.value && ownStatus.value == null) {
        registerStatus(props.value)
      }
    }
  )

  // 分兩個 effect：選取狀態每選一個值都會變；內容（值、HTML、運算子）只有 option 增減或內容改變才變。
  // 內容沒變就不換掉 status.values／options，主元件依內容重算的東西（v-model 補套用、tag HTML 同步）才不會每選一個值就全部重算。
  // 兩個都等所有元件更新完才寫（post）：預設的 pre 會在主元件更新之後逐一寫入，每寫一個就把主元件再排進同一輪更新，
  // 上百個 dropdown 時超過 Vue 的遞迴上限而中斷更新（同 useRegistration 的 option 註冊）
  watchEffect(
    () => {
      const status = ownStatus.value
      if (status == null) return
      status.isAllOptionSelected = isAllOptionSelected.value
      status.isHidden = isHidden.value
      status.isDone = isDone.value
      status.isSelectable = isSelectable.value
    },
    { flush: 'post' }
  )

  watchEffect(
    () => {
      const status = ownStatus.value
      if (status == null) return
      const options = valueOptions.value
      status.values = options.map((option) => option.value)
      status.titleElm = getTitleInnerHTML.value
      status.classList = classList.value
      status.custom = props.custom
      status.operators = operators.value
      status.options = createDict(
        options.map((option) => [
          option.value,
          { valueElm: option.valueElm, displayValue: option.displayValue }
        ])
      )
    },
    { flush: 'post' }
  )

  onBeforeUnmount(() => {
    if (props.value) unregisterStatus(props.value)
  })

  // ============== PROVIDE ==============

  const state: DropdownState = reactive({
    isDone,
    displayAll: myDisplayAll,
    titleHtml: getTitleInnerHTML,
    classList,
    contentVersion,
    isAnyOptionSearchMatched,
    operators,
    selectedTags,
    isKeyUsed
  })
  provide(dropdownContextKey, {
    props,
    state: readonly(state) as DeepReadonly<DropdownState>,
    optionStatus
  })

  return {
    elDropdown,

    props,
    myDisplayAll,
    hasVNodeTitle,
    isHidden,
    isSelecting,
    isChildEditing,

    getTitleInnerHTML
  }
}
