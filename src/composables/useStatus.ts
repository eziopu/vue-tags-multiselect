import { watch, computed, onMounted } from 'vue'
import type { AppEmit, AppProps } from '../types'
import type { UseStatusDeps } from './types'

export default function useStatus(props: Readonly<AppProps>, emit: AppEmit, dep: UseStatusDeps) {
  // ============== DATA ==============

  const elInputValue = dep.elInputValue

  const isEditMode = dep.isEditMode

  const isElDropdownVisible = dep.isElDropdownVisible

  // ============== COMPUTED ==============
  const appIsFinish = dep.appIsFinish

  const isAllDropdownIsDown = dep.isAllDropdownIsDown

  const status = computed<string[]>(() => {
    const result: string[] = []
    if (props.disabled == true) result.push('disabled')
    if (props.loading == true) result.push('loading')
    if (elInputValue.value != '' && props.search == true) {
      result.push('searching')
    }
    if (isEditMode.value == true) {
      result.push('editing')
    }
    if (isElDropdownVisible.value == true) result.push('selecting')
    if (appIsFinish.value == true) {
      result.push('finish')
    }
    if (appIsFinish.value == false && isAllDropdownIsDown.value == true) {
      result.push('delect-down')
    }

    return result
  })

  // ============== LOG ==============

  const returnLogs: Record<string, string> = {
    searching: 'searching',
    editing: 'edit the tag',
    finish: 'app is done',
    'delect-down': 'the options have been selected',
  }

  // 掛載期間 dropdown／option 陸續註冊，status 會一直變；掛載完才開始 emit，
  // 第一次 emit 的 oldValue 是掛載完成時的狀態（watcher 本身在 setup 建立，才會隨元件自動停止）
  let isMounted = false
  onMounted(() => {
    isMounted = true
  })

  watch(status, (newValue: string[], oldValue: string[]) => {
    if (!isMounted) {
      return
    }

    Object.keys(returnLogs).forEach((key) => {
      if (newValue.indexOf(key) != -1 && oldValue.indexOf(key) == -1) {
        dep.log(returnLogs[key])
      }
    })

    // computed 每次都回傳新陣列，要比內容；內容沒變（例如搜尋字串從 a 變 ab）就不 emit
    if (newValue.join() != oldValue.join()) {
      emit('status', newValue)
    }
  })

  return {
    status,
  }
}
