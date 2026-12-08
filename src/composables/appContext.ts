import { inject, provide, reactive, readonly } from 'vue'
import type { DeepReadonly, Ref } from 'vue'
import type { AppProps, DropdownStatusMap } from '../types'
import { appContextKey } from '../injectionKeys'
import type { AppActions, AppContext, AppLogger, AppState } from '../injectionKeys'

/** 每個欄位可以直接給 ref／computed（provide 時展開），或本身就是 reactive 的值 */
type AppStateSource = { [K in keyof AppState]: AppState[K] | Ref<AppState[K]> }

/**
 * 主元件給子元件（dropdown、option、tag）的唯一 context。子元件讀得到哪些狀態、能呼叫哪些動作都在這裡列出，
 * 狀態以唯讀提供：子元件要改狀態一律呼叫 actions
 */
export function provideAppContext(input: {
  props: Readonly<AppProps>
  state: AppStateSource
  dropdownStatus: DropdownStatusMap
  actions: AppActions
  logger: AppLogger
}): AppContext {
  const context: AppContext = {
    props: input.props,
    // reactive 會展開裡面的 ref；子元件讀 state.editTagId 之類就是值，而且有響應
    state: readonly(reactive(input.state)) as DeepReadonly<AppState>,
    dropdownStatus: input.dropdownStatus,
    actions: input.actions,
    logger: input.logger
  }
  provide(appContextKey, context)
  return context
}

/** 子元件取得主元件的 context；不在 <v-tags-multiselect> 裡就丟錯（否則之後會在讀狀態時才莫名出錯） */
export function injectAppContext(component: string): AppContext {
  const context = inject(appContextKey, null)
  if (context == null) {
    throw new Error(`[v-tags-multiselect] <${component}> must be used inside <v-tags-multiselect>`)
  }
  return context
}
