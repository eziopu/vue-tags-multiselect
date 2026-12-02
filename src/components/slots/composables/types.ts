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
}

export interface UseRegistrationDeps {
  elOption: Ref<HTMLElement | null>
  isHidden: ComputedRef<boolean>
  isSelected: ComputedRef<boolean>
  isSearchable: ComputedRef<boolean>
}
