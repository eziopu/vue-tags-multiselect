import type { ComputedRef, Ref } from "vue";
import type { OperatorOption } from "../../../types";

export interface UseSearchDeps {
  innerHTML: ComputedRef<string | null>
}

export interface UseOptionDeps {
  isCanSearch: ComputedRef<boolean>
  isSearchable: ComputedRef<boolean>
  selectOption: (event?: Event) => void
  currentOperator: ComputedRef<OperatorOption>
  elOption: Readonly<Ref<HTMLElement | null>>
}

export interface UseRegistrationDeps {
  innerHTML: ComputedRef<string | null>
  selectOption: (event?: Event, operator?: string | null) => void
  isHidden: ComputedRef<boolean>
  isSelected: ComputedRef<boolean>
  isSearchable: ComputedRef<boolean>
}
