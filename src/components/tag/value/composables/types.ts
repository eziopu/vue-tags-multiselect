import type { ComputedRef, Ref } from "vue";
import type { TagValueComponentProp } from "../../../../types";

export interface TagValueProps {
  tag: TagValueComponentProp
}

export interface UseInputDeps {
  deleteTag: (where?: string, reason?: string) => void
}

export interface UseValueDeps {
  elInput: Ref<HTMLInputElement | null>
  inputValue: Ref<string>
}

export interface UseKeyboardDeps {
  elInput: Ref<HTMLInputElement | null>
  inputValue: Ref<string>
  nextWillDelete: Ref<boolean>
  keydownHorizontalLock: Ref<boolean>
  editByInput: ComputedRef<boolean>
  deleteTag: (where?: string, reason?: string) => void
  valueRepeatFlashing: () => void
  isDuplicateValue: (value: string) => boolean
  commitInput: () => void
}
