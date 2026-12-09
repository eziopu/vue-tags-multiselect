import type { ComputedRef, Ref } from 'vue'
import type { OperatorOption, OptionContent } from '../../../types'

export interface UseSearchDeps {
  innerHTML: ComputedRef<string | null>
}

export interface UseOptionDeps {
  isSearching: ComputedRef<boolean>
  isSearchMatched: ComputedRef<boolean>
  selectOption: (event?: Event) => void
  currentOperator: ComputedRef<OperatorOption>
  elOption: Readonly<Ref<HTMLElement | null>>
}

export interface UseRegistrationDeps {
  innerHTML: ComputedRef<string | null>
  content: OptionContent
  selectOption: (event?: Event, operator?: string | null) => void
  isHidden: ComputedRef<boolean>
  isSearchMatched: ComputedRef<boolean>
  isDisabled: ComputedRef<boolean>
}
