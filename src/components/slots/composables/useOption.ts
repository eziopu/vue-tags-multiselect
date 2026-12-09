import { ref, computed, watch, onMounted } from 'vue'

import { injectAppContext } from '../../../composables/appContext'
import { injectDropdownContext } from './dropdownContext'
import { DEFAULT_OPERATOR } from '../../../models'
import type { VOptionPropsType } from '../../../types'
import type { UseOptionDeps } from './types'

export default function useOption(props: Readonly<VOptionPropsType>, dep: UseOptionDeps) {
  // ============== INJECTs ================

  const app = injectAppContext('v-tag-option')
  const appState = app.state
  const dropdown = injectDropdownContext()
  const dropdownProps = dropdown.props
  const dropdownState = dropdown.state

  // ============== DATA ==============

  // 滑鼠停留
  const isHover = ref(false)

  // 鍵盤上下選到自己
  const isKeyboardActive = computed(
    () =>
      appState.keyboardActiveOption != null && appState.keyboardActiveOption === dep.elOption.value
  )

  // 按上下鍵時清掉滑鼠停留的高亮，畫面上只留鍵盤選到的那一個
  watch(
    () => appState.keyboardActiveOption,
    (option) => {
      if (option != null) {
        isHover.value = false
      }
    }
  )

  const isHighlighted = computed(() => isHover.value || isKeyboardActive.value)

  // ============== COMPUTED ==============

  const { isSearching, isSearchMatched, currentOperator } = dep

  // 同一個值可以搭配不同運算子各成一個 tag，所以只看目前運算子下有沒有選過
  const isSelected = computed(() => {
    return appState.tags.find((tag) => {
      return (
        tag.key == dropdownProps.value &&
        tag.value == props.value &&
        (tag.operator ?? DEFAULT_OPERATOR) == currentOperator.value.value
      )
    })
      ? true
      : false
  })

  const isSelectedByKey = computed(() => {
    return appState.tags.find((tag) => {
      return tag.key == dropdownProps.value
    })
      ? true
      : false
  })

  const isHidden = computed(() => {
    if (dropdownProps.system == true) {
      return false
    }

    // dropdown 設了 hidden：整組不顯示，option 也算隱藏，鍵盤上下鍵才不會選到看不見的 option
    if (dropdownProps.hidden == true) {
      return true
    }

    const isTitle = props.title
    // 已被選取
    if (isSelected.value == true) {
      return true
    }

    // 編輯模式
    if (appState.editTagId != -1) {
      if (isTitle) {
        return true
      }
      return appState.stashTag.key != dropdownProps.value ? true : false
    }

    // selecting no key
    if (appState.conjunction == 'AND' || appState.conjunction == '') {
      if (isSelectedByKey.value == true) {
        return true
      }
    }

    // 使用者點了 OR：只列出已用過的 key（為同一個 key 再加一個值），還沒用過的 key 不列
    if (appState.isORChosen == true && isSelectedByKey.value == false) {
      return true
    }

    // dropdown 已全部選擇過 且未啟用custom
    if (dropdownState.isDone == true) {
      return true
    }

    // 一般選擇情境
    if (appState.stashTag.key != undefined) {
      if (appState.stashTag.key != dropdownProps.value) {
        return true
      }
      if (isTitle) {
        return true
      }
      // 運算子還沒選（系統選單正在列出運算子）時，先不顯示值
      if (appState.stashTag.operator == null) {
        return true
      }
      // 輸入框的字用來搜尋這個 dropdown 的值
      return isSearching.value == true && isSearchMatched.value == false
    }

    if (isSearching.value == true) {
      if (isTitle == true) {
        return dropdownState.isAnyOptionSearchMatched == true ? false : !isSearchMatched.value
      } else {
        return !isSearchMatched.value
      }
    }

    if (isTitle == false) {
      return !dropdownState.displayAll
    }

    return false
  })

  // ============== Init to selected ====================

  const { selectOption } = dep

  const { log, log2 } = app.logger
  onMounted(() => {
    if (props.selected == true && appState.hasModelValue == true) {
      log('selected', `option key:${dropdownProps.value}, value:${props.value}`)
      log2(`props.selected is ignored because v-model has a value`)
      return
    }
    if (props.selected == true) {
      log('selected', `option key:${dropdownProps.value}, value:${props.value}`)
      log2(`props.selected is true`)
      log2(`the tag will be automatically generated`)
      selectOption()
    }
  })

  return {
    props,
    isSelected,
    isHover,
    isHighlighted,
    isKeyboardActive,
    isHidden
  }
}
