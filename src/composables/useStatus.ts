import { watch, computed, onMounted } from 'vue'
import type { AppEmit, AppProps, StatusValue } from '../types'
import type { UseStatusDeps } from './types'

export default function useStatus(props: Readonly<AppProps>, emit: AppEmit, dep: UseStatusDeps) {
  // ============== DATA ==============

  const elInputValue = dep.elInputValue

  const isEditMode = dep.isEditMode

  const isElDropdownVisible = dep.isElDropdownVisible

  // ============== COMPUTED ==============
  const appIsFinish = dep.appIsFinish

  const isAllDropdownIsDown = dep.isAllDropdownIsDown

  const status = computed<StatusValue[]>(() => {
    const result: StatusValue[] = []
    if (props.disabled == true) result.push('disabled')
    if (props.loading == true) result.push('loading')
    if (elInputValue.value != '' && props.searchable == true) {
      result.push('searching')
    }
    if (isEditMode.value == true) {
      result.push('editing')
    }
    if (isElDropdownVisible.value == true) result.push('selecting')
    if (appIsFinish.value == true) {
      result.push('finish')
    }
    // 選項都選完、但仍可建立標籤（create）；不能建立時選完就是 finish
    if (
      appIsFinish.value == false &&
      isAllDropdownIsDown.value == true &&
      props.creatable == true
    ) {
      result.push('select-done')
    }

    return result
  })

  // ============== LOG ==============

  const returnLogs: Partial<Record<StatusValue, string>> = {
    searching: 'searching',
    editing: 'edit the tag',
    finish: 'app is done',
    'select-done': 'the options have been selected'
  }

  // 掛載期間 dropdown／option 陸續註冊，status 會一直變；掛載完才開始 emit，
  // 第一次 emit 的 oldValue 是掛載完成時的狀態（watcher 本身在 setup 建立，才會隨元件自動停止）
  let isMounted = false
  onMounted(() => {
    isMounted = true
  })

  watch(status, (newValue: StatusValue[], oldValue: StatusValue[]) => {
    if (!isMounted) {
      return
    }

    for (const [key, message] of Object.entries(returnLogs) as [StatusValue, string][]) {
      if (newValue.includes(key) && !oldValue.includes(key)) {
        dep.log('status', message)
      }
    }

    // computed 每次都回傳新陣列，要比內容；內容沒變（例如搜尋字串從 a 變 ab）就不 emit
    if (newValue.join() != oldValue.join()) {
      emit('status', newValue)
    }
  })

  return {
    status
  }
}
