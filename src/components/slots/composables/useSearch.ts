import { computed } from 'vue'

import { injectAppContext } from '../../../composables/appContext'
import { injectDropdownContext } from './dropdownContext'
import htmlToText from '../../../utils/htmlToText'
import type { VOptionPropsType } from '../../../types'
import type { UseSearchDeps } from './types'

export default function useSearch(props: Readonly<VOptionPropsType>, dep: UseSearchDeps) {
  // ============== INJECT ================

  const app = injectAppContext('v-tag-option')
  const appProps = app.props

  const dropdownProps = injectDropdownContext().props

  // ============== DATA ================

  // 標題 option 以所屬 dropdown 的 value 搜尋；用 computed，prop 改變時才會跟著變
  const value = computed(() => (props.title ? dropdownProps.value : props.value))

  const innerHTML = dep.innerHTML

  // ============== COMPUTED ==============

  // 去掉標籤後的文字；還沒掛載（沒有內容）時為 null
  const strippedInnerHTML = computed(() => {
    return innerHTML.value == null ? null : htmlToText(innerHTML.value)
  })

  // v-tag-option 沒有 system prop（原本的 `props.system == false` 恆為 false），
  // 所以條件等同「有開 search 且輸入框有值」
  const isSearching = computed(() => {
    return appProps.searchable == true && app.state.inputValue != ''
  })

  const isSearchMatched = computed(() => {
    if (isSearching.value == false) {
      return false
    }

    // 字面文字、不分大小寫比對（不用正則，輸入 "(" 之類的字元也不會出錯）
    const keyword = app.state.inputValue.toLowerCase()
    const isValueMatched = String(value.value).toLowerCase().includes(keyword)
    const isContentMatched =
      strippedInnerHTML.value != null && strippedInnerHTML.value.toLowerCase().includes(keyword)

    return isValueMatched || isContentMatched
  })

  return {
    isSearching,
    isSearchMatched
  }
}
