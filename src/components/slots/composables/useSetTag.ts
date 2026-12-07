import { ref, computed, inject } from 'vue'

import { getTagModel } from '../../../models'
import type { OperatorOption, TagModel, VOptionPropsType } from '../../../types'

import clearHTML from '../../../utils/clearHTML'
import useDomVersion from '../../../composables/useDomVersion'
import normalizeOperators from '../../../utils/operators'

import {
  appPropsKey,
  appStashTagKey,
  appEditTagIdKey,
  appUpdateTagKey,
  appReFocusKey,
  appNextReFocusDontInitKey,
  appSetStashTagKey,
  appSetTagToTagsKey,
  dropdownPropsKey,
  dropdownClassListKey,
  dropdownGetTitleInnerHTMLKey,
  dropdownOperatorsKey,
  dropdownContentVersionKey
} from '../../../injectionKeys'

import { defaultDropdownProps } from '../models'

export default function useSetTag(
  props: Readonly<VOptionPropsType>,
  emit: (event: 'click', e?: Event) => void
) {
  // ============== REFS ==============

  const elOption = ref<HTMLElement | null>(null)

  // ============== INJECTs ================

  const appProps = inject(appPropsKey)!
  const appEditTagId = inject(appEditTagIdKey)!
  const appUpdateTag = inject(appUpdateTagKey)!
  const appReFocus = inject(appReFocusKey)!
  const appNextReFocusDontInit = inject(appNextReFocusDontInitKey)!
  const appSetStashTag = inject(appSetStashTagKey)!
  const appSetTagToTags = inject(appSetTagToTagsKey)!

  const dropdownProps = inject(dropdownPropsKey, defaultDropdownProps)
  const dropdownClassList = inject(
    dropdownClassListKey,
    computed(() => [] as string[])
  )
  const dropdownGetTitleInnerHTML = inject(
    dropdownGetTitleInnerHTMLKey,
    computed((): string | null => '')
  )
  const dropdownOperators = inject(
    dropdownOperatorsKey,
    computed(() => normalizeOperators([]))
  )
  const appStashTag = inject(appStashTagKey)!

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
  const contentVersion =
    inject(dropdownContentVersionKey, null) ??
    useDomVersion(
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
    return dropdownOperators.value[0]
  })

  const prototypeStashTag = computed(() => {
    const result = Object.seal({ ...getTagModel() })
    result.custom = dropdownProps.custom
    result.classList = dropdownClassList.value
    result.displayValue = props.displayValue

    if (props.title) {
      result.key = dropdownProps.value
      result.titleElm = innerHTML.value
      // 有多個運算子時先留空（null），由使用者在下一步選；只有一個就直接帶入
      const operators = dropdownOperators.value
      result.operator = operators.length > 1 ? null : operators[0].value
      result.operatorElm = operators.length > 1 ? null : operators[0].label
    } else {
      result.key = dropdownProps.value
      result.titleElm = dropdownGetTitleInnerHTML.value
      result.value = props.value
      result.valueElm = innerHTML.value
      result.operator = currentOperator.value.value
      result.operatorElm = currentOperator.value.label
    }
    return result
  })

  /** pushTag() 指定運算子時，用它取代目前的運算子（找不到就維持原樣） */
  const withOperator = (tag: TagModel, operator: string | null | undefined): TagModel => {
    const matched = dropdownOperators.value.find((item) => item.value === operator)
    return matched ? { ...tag, operator: matched.value, operatorElm: matched.label } : tag
  }

  // 程式觸發的選取（selected prop、pushTag()、custom 值對應到 option）不檢查 disabled，
  // 語意同 HTML 的 <option disabled selected>：已選取、但使用者不能操作
  const selectOption = (event?: Event, operator: string | null = null): void => {
    emit('click', event)

    if (!props.title && props.value == '') {
      return
    }

    const tag = props.title
      ? prototypeStashTag.value
      : withOperator(prototypeStashTag.value, operator)

    // 編輯模式
    if (appEditTagId.value != -1) {
      appUpdateTag(tag)
      appReFocus()
      return
    }

    if (tag.valueElm != null) {
      appSetTagToTags(tag)
      appSetStashTag()
    } else {
      appSetStashTag(tag)
      appNextReFocusDontInit()
    }
    appReFocus()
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
    handleClick
  }
}
