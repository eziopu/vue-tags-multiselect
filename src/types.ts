import type { Ref, ComputedRef } from 'vue'

// ====== Core Data Models ======

export interface TagModel {
  index: number
  key: string | null
  value: string | null
  valueElm: string | null
  titleElm: string | null
  classList: string[]
  custom: boolean
  displayValue: boolean
}

export interface TagsGroupByKeyModel {
  key: string | null
  values: TagsGroupByKeyValueModel[]
  titleElm: string | null
  classList: string[]
}

export interface TagsGroupByKeyValueModel {
  index: number
  key: string | null
  custom: boolean
  value: string | null
  valueElm: string | null
  displayValue: boolean
}

export interface PlaceholdersModel {
  initial: string
  loading: string
  selectDown: string
  finish: string
  tagValueRepeat: string
}

export interface KeydownModel {
  enterLock: boolean
  verticalIndex: number
  verticalLock: boolean
  horizontalIndex: number
  horizontalLock: boolean
  backspaceLock: boolean
}

export interface AppCallOptionSetTag {
  key: string | null
  value: string | null
  valueIsCustome: boolean
}

// ====== Dropdown Status ======

export interface DropdownStatusEntry {
  isAllOptionSelected: boolean
  isDown: boolean
  isHidden?: boolean
  /** 這個 dropdown 底下（非標題）option 的 value */
  values: string[]
  /** 以下供外部設定 v-model 時組出與點選相同的 tag */
  titleElm: string | null
  classList: string[]
  custom: boolean
  options: Record<string, { valueElm: string | null; displayValue: boolean }>
}

export type DropdownStatusMap = Record<string, DropdownStatusEntry>

export interface OptionStatusEntry {
  /** option 的 value；標題 option 為所屬 dropdown 的 value */
  value: string
  /** option 的 innerHTML（tag 顯示用） */
  valueElm: string | null
  displayValue: boolean
  isTitle: boolean
  isHidden: boolean
  isSelected: boolean
  isBeSearched: boolean
}

export type OptionStatusMap = Record<string, OptionStatusEntry>

export interface RequestOptionClick {
  key: string
  value: string
}

// ====== v-model ======

/** v-model 的一筆 tag（2.0 預設格式） */
export interface TagToken {
  /** null = 從輸入框直接建立、不屬於任何 dropdown */
  key: string | null
  operator: string
  value: string
  /** 使用者自行輸入的值（不是既有 option） */
  custom?: boolean
}

/** `groupByKey` 開啟時的 v-model 格式（1.x 格式），無法得知 tag 順序 */
export type GroupedModelValue = Record<string, (string | null)[]>

export type ModelValue = TagToken[] | GroupedModelValue

// ====== Processed Options ======

export interface ProcessedDropdown {
  disabled: boolean
  divided: boolean
  displayAll: boolean
  hidden: boolean
  custom: boolean
  value: string
  class?: string
  values: ProcessedOption[]
}

export interface ProcessedOption {
  title: boolean
  displayValue: boolean
  disabled: boolean
  divided: boolean
  selected: boolean
  value: string
  class?: string
  element?: string
}

// ====== Options Input ======

export type OptionsInput =
  | Record<string, (string | OptionInputObject)[]>
  | DropdownInputObject[]

export interface OptionInputObject {
  title?: boolean
  displayValue?: boolean
  disabled?: boolean
  divided?: boolean
  selected?: boolean
  value?: string
  element?: string
  class?: string
}

export interface DropdownInputObject {
  disabled?: boolean
  divided?: boolean
  displayAll?: boolean
  hidden?: boolean
  custom?: boolean
  value?: string
  class?: string
  values: (string | OptionInputObject)[]
}

// ====== Component Props (for provide/inject) ======

export interface AppProps {
  modelValue?: ModelValue
  groupByKey: boolean
  disabled: boolean
  loading: boolean
  dropdownLoading: boolean
  search: boolean
  transition: boolean
  create: boolean
  clearable: boolean
  merge: boolean
  keyboard: boolean
  conjunction: string
  deleteIcon: string
  tagPosition: string
  debugLog: boolean
  placeholders: Partial<PlaceholdersModel>
  placeholder: string
  options: OptionsInput
}

export interface VDropdownPropsType {
  disabled: boolean
  divided: boolean
  displayAll: boolean
  hidden: boolean
  custom: boolean
  system: boolean
  value: string
}

export interface VOptionPropsType {
  title: boolean
  displayValue: boolean
  disabled: boolean
  divided: boolean
  selected: boolean
  value: string
}

// ====== Tag component props ======
// tag/main.vue 的 tag prop 可能是 TagModel（未合併）或 TagsGroupByKeyModel（合併後），
// Vue template 無法有效 narrow union type，因此使用合併介面。
export interface TagComponentProp {
  index?: number
  key: string | null
  value?: string | null
  valueElm?: string | null
  titleElm: string | null
  classList: string[]
  custom?: boolean
  displayValue?: boolean
  values?: TagsGroupByKeyValueModel[]
}

// tag/value/index.vue 的 tag prop，同時涵蓋 TagModel 和 TagsGroupByKeyValueModel 的共有欄位
export interface TagValueComponentProp {
  index: number
  key: string | null
  value: string | null
  valueElm: string | null
  custom: boolean
  displayValue: boolean
}

// ====== Emits ======

export type VTagsMultiselectEmits = {
  'update:modelValue': [value: ModelValue]
  focus: []
  blur: []
  clear: []
  status: [value: string[]]
  'input-value': [value: Ref<string>]
  'visible-change': [value: ComputedRef<boolean>]
  'remove-tag': [value: { key: string | null; value: string | null }]
  'selecting-tag': [value: Partial<TagModel> | Record<string, never>]
}

// 與 Vue defineEmits<T>() 回傳的型別結構相同，讓 composable 能接收 main.vue 的 emit
type UnionToIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (arg: infer I) => void
  ? I
  : never

export type EmitFnOf<E extends Record<string, unknown[]>> = UnionToIntersection<
  { [K in keyof E]: (event: K, ...args: E[K]) => void }[keyof E]
>

export type AppEmit = EmitFnOf<VTagsMultiselectEmits>

// ====== Log ======

export type LogType = 'info' | 'warning' | 'success' | 'error' | 'method'
