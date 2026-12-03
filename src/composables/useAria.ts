import { computed, provide } from 'vue'
import type { AppProps } from '../types'
import type { UseAriaDeps } from './types'
import { getAriaLabelsModel } from '../models'
import { appAriaLabelsKey } from '../injectionKeys'
import useUniqueId from './useUniqueId'

/**
 * WAI-ARIA combobox 模式：輸入框是 combobox、下拉選單是 listbox，
 * 鍵盤上下選到的 option 以 aria-activedescendant 告訴螢幕閱讀器（焦點一直留在輸入框）
 */
export default function useAria(props: Readonly<AppProps>, dep: UseAriaDeps) {
  const listboxId = useUniqueId('v-tags-multiselect-listbox')

  const ariaLabels = computed(() => getAriaLabelsModel(props.ariaLabels))

  const activeDescendant = computed(() => dep.keyboardActiveOption.value?.id || undefined)

  provide(appAriaLabelsKey, ariaLabels)

  return {
    listboxId,
    ariaLabels,
    activeDescendant,
  }
}
