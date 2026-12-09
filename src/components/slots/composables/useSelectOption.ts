import { ref, computed, markRaw, onBeforeUnmount, useSlots } from 'vue'

import { getTagModel } from '../../../models'
import type { OperatorOption, OptionContent, TagModel, VOptionPropsType } from '../../../types'

import clearHTML from '../../../utils/clearHTML'
import useDomVersion from '../../../composables/useDomVersion'
import { injectAppContext } from '../../../composables/appContext'
import { injectDropdownContext } from './dropdownContext'

export default function useSelectOption(
  props: Readonly<VOptionPropsType>,
  emit: (event: 'click', e?: Event) => void
) {
  // ============== REFS ==============

  const elOption = ref<HTMLElement | null>(null)

  // ============== INJECTs ================

  const app = injectAppContext('v-tag-option')
  const appProps = app.props
  const appStashTag = app.state.stashTag

  const dropdown = injectDropdownContext()
  const dropdownProps = dropdown.props
  const dropdownState = dropdown.state

  // ============== COMPUTED ==============

  const isDisabled = computed(() => {
    if (dropdownProps.disabled == true) {
      return true
    }
    return props.disabled || appProps.disabled
  })

  // option 的內容（slot 渲染出的 HTML）：掛載後才有；之後內容改變（例如切換語系）也會重算，
  // 搜尋、註冊名稱與新 tag 的 HTML 都讀它。已經建立的 tag 保留建立當時的 HTML。
  // 變動由所屬 dropdown 的 observer 計數（大量 option 時不必各掛一個）；不在 dropdown 裡才自己觀察
  const contentVersion = dropdown.inDropdown
    ? computed(() => dropdownState.contentVersion)
    : useDomVersion(
        elOption,
        { childList: true, subtree: true, characterData: true, attributes: true },
        // 只有 option 自己的屬性變了（hover、hidden 等 class）不影響內容
        (mutations) =>
          mutations.some(
            (mutation) => mutation.type !== 'attributes' || mutation.target !== elOption.value
          )
      )
  const innerHTML = computed(() => {
    void contentVersion.value
    if (elOption.value == null) {
      return null
    }
    return clearHTML(elOption.value.innerHTML) || ''
  })

  // 值要搭配的運算子：正在這個 dropdown 選值時，用暫存 tag 已選好的運算子；
  // 否則（例如 display-all 直接點值）用第一個運算子
  const currentOperator = computed<OperatorOption>(() => {
    if (appStashTag.key == dropdownProps.value && appStashTag.operator != null) {
      return { value: appStashTag.operator, label: appStashTag.operatorElm ?? appStashTag.operator }
    }
    return dropdownState.operators[0]
  })

  // tag 直接渲染 option 的 default slot（使用端的 scoped style、元件、事件都帶得過去）。
  // slot 裡讀到的響應式資料（例如 $t() 的語系）由 tag 的渲染自己追蹤；另外讀 innerHTML，
  // 父層換掉 slot 的內容（例如 v-for 的資料換了一份）時 option 重繪、innerHTML 改變，tag 也跟著重繪。
  // option 卸載後 innerHTML 不會再變，只渲染最後一次的 slot（slot 屬於父層，父層還在就能用）
  const slots = useSlots()
  let isUnmounted = false
  onBeforeUnmount(() => {
    isUnmounted = true
  })
  const content: OptionContent = markRaw({
    render: () => {
      if (!isUnmounted) {
        void innerHTML.value
      }
      return slots.default?.() ?? []
    }
  })

  const prototypeStashTag = computed(() => {
    const result = Object.seal({ ...getTagModel() })
    result.custom = dropdownProps.custom
    result.classList = [...dropdownState.classList]
    result.displayValue = props.displayValue

    if (props.title) {
      result.key = dropdownProps.value
      result.titleElm = innerHTML.value
      // 有多個運算子時先留空（null），由使用者在下一步選；只有一個就直接帶入
      const operators = dropdownState.operators
      result.operator = operators.length > 1 ? null : operators[0].value
      result.operatorElm = operators.length > 1 ? null : operators[0].label
    } else {
      result.key = dropdownProps.value
      result.titleElm = dropdownState.titleHtml
      result.value = props.value
      result.valueElm = innerHTML.value
      result.operator = currentOperator.value.value
      result.operatorElm = currentOperator.value.label
    }
    return result
  })

  /** pushTag() 指定運算子時，用它取代目前的運算子（找不到就維持原樣） */
  const withOperator = (tag: TagModel, operator: string | null | undefined): TagModel => {
    const matched = dropdownState.operators.find((item) => item.value === operator)
    return matched ? { ...tag, operator: matched.value, operatorElm: matched.label } : tag
  }

  // 程式觸發的選取（selected prop、pushTag()、custom 值對應到 option）不檢查 disabled，
  // 語意同 HTML 的 <option disabled selected>：已選取、但使用者不能操作
  const selectOption = (event?: Event, operator: string | null = null): void => {
    emit('click', event)

    if (!props.title && props.value == '') {
      return
    }

    // 標題的內容在選取時才找：註冊表不是響應式的，放進 computed 會留著還沒註冊時的結果
    const tag: TagModel = props.title
      ? { ...prototypeStashTag.value, titleContent: content }
      : {
          ...withOperator(prototypeStashTag.value, operator),
          valueContent: content,
          titleContent: app.actions.findOptionContent(dropdownProps.value, null)
        }

    // 編輯中、標題、值各走主元件的哪一步，由 useFlow 決定
    app.actions.applyOptionTag(tag)
  }

  // 使用者操作（滑鼠點擊、鍵盤 Enter 會呼叫 option.click()）才擋 disabled
  const handleClick = (event?: Event) => {
    if (isDisabled.value) return
    selectOption(event)
  }

  return {
    elOption,
    isDisabled,
    selectOption,
    currentOperator,
    innerHTML,
    content,
    handleClick
  }
}
