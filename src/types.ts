// ====== Core Data Models ======

export interface TagModel {
  /** 穩定的 id（建立順序遞增，刪除不會重排）；也是畫面上 tag 的 :key */
  id: number
  key: string | null
  value: string | null
  valueElm: string | null
  titleElm: string | null
  classList: string[]
  custom: boolean
  displayValue: boolean
  /** 運算子；null 只會出現在暫存 tag 的「選運算子」階段 */
  operator: string | null
  /** 運算子的顯示 HTML（label） */
  operatorElm: string | null
}

export interface TagsGroupByKeyModel {
  key: string | null
  operator: string | null
  operatorElm: string | null
  values: TagsGroupByKeyValueModel[]
  titleElm: string | null
  classList: string[]
}

export interface TagsGroupByKeyValueModel {
  id: number
  key: string | null
  operator: string | null
  custom: boolean
  value: string | null
  valueElm: string | null
  displayValue: boolean
}

// ====== Operators ======

/** `<v-tag-dropdown :operators>` 的寫法：字串是簡寫，物件的 label 可放 HTML */
export type OperatorInput = string | { value: string; label?: string }

export interface OperatorOption {
  value: string
  label: string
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
  /** 正規化後的運算子，至少一個（沒設定時為預設的「等於」） */
  operators: OperatorOption[]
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

// ====== Option registry ======

/** 每個 `<v-tag-option>` 註冊進來的操作介面；欄位用 getter，prop 改變後讀到的也是最新值 */
export interface OptionHandle {
  key: () => string
  value: () => string
  isTitle: () => boolean
  /** 重複而被隱藏的 option 不能用 */
  isUsable: () => boolean
  /** 與使用者點選相同的選取流程；operator 為 pushTag() 指定的運算子 */
  select: (operator?: string | null) => void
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

// ====== Expose ======

/** `pushTag()` 的參數 */
export interface PushTagInput {
  /** dropdown 的 value；省略時用正在選取中的 dropdown，都沒有就建立沒有 key 的 tag */
  key?: string | null
  value: string
  /** 運算子；省略時用正在選取中已選的，再沒有就用該 dropdown 的第一個 */
  operator?: string | null
  /** 值的顯示 HTML（開發者提供，會以 v-html 渲染） */
  valueElm?: string | null
  /** 標題的顯示 HTML（開發者提供，會以 v-html 渲染） */
  titleElm?: string | null
  classList?: string[]
}

// ====== Processed Options ======

export interface ProcessedDropdown {
  disabled: boolean
  divided: boolean
  displayAll: boolean
  hidden: boolean
  custom: boolean
  value: string
  class?: string
  operators: OperatorInput[]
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
  operators?: OperatorInput[]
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
  operators: OperatorInput[]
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
  id?: number
  key: string | null
  value?: string | null
  valueElm?: string | null
  titleElm: string | null
  classList: string[]
  custom?: boolean
  displayValue?: boolean
  operator?: string | null
  operatorElm?: string | null
  values?: TagsGroupByKeyValueModel[]
}

// tag/value/index.vue 的 tag prop，同時涵蓋 TagModel 和 TagsGroupByKeyValueModel 的共有欄位
export interface TagValueComponentProp {
  id: number
  key: string | null
  operator: string | null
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
  'input-value': [value: string]
  'visible-change': [value: boolean]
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
