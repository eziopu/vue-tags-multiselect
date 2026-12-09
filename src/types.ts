import type { VNode } from 'vue'

// ====== Core Data Models ======

/**
 * option 的內容（default slot）：tag 直接渲染它，使用端的 scoped style、元件與事件都和 option 一樣。
 * option 卸載後仍可渲染最後一次的內容（slot 屬於父層，父層還在就能用）
 */
export interface OptionContent {
  render: () => VNode[]
}

export interface TagModel {
  /** 穩定的 id（建立順序遞增，刪除不會重排）；也是畫面上 tag 的 :key */
  id: number
  key: string | null
  value: string | null
  /** 值 option 的 HTML 快照：判斷是否為 custom、念給螢幕閱讀器，沒有 valueContent 時直接顯示 */
  valueElm: string | null
  /** 標題 option 的 HTML 快照（同 valueElm） */
  titleElm: string | null
  /** 值 option 的內容；tag 優先渲染它。pushTag() 給的 HTML、使用者輸入的值沒有 */
  valueContent: OptionContent | null
  /** 標題 option 的內容 */
  titleContent: OptionContent | null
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
  titleContent: OptionContent | null
  classList: string[]
}

export interface TagsGroupByKeyValueModel {
  id: number
  key: string | null
  operator: string | null
  custom: boolean
  value: string | null
  valueElm: string | null
  valueContent: OptionContent | null
  displayValue: boolean
}

// ====== Operators ======

/** `<v-tag-dropdown :operators>` 的寫法：字串是簡寫，物件的 label 可放 HTML */
export type OperatorInput = string | { value: string; label?: string }

export interface OperatorOption {
  value: string
  label: string
}

/** `placeholders` prop：輸入框在各狀態下的提示文字，以及畫面上的其他文字 */
export interface PlaceholdersModel {
  initial: string
  loading: string
  selectDone: string
  finish: string
  /** 就地編輯 tag 時輸入了重複值的提示 */
  tagValueRepeat: string
}

/** `aria-labels` prop：螢幕閱讀器用的文字（畫面上不顯示） */
export interface AriaLabelsModel {
  /** 輸入框的名稱（placeholder 會隨狀態改變，也可能是空的，不能當名稱） */
  input: string
  /** 下拉選單的名稱 */
  listbox: string
  /** tag 刪除鈕；後面會接上 tag 的文字，例如「Remove Country Taiwan」 */
  removeTag: string
  /** 清除鈕 */
  clear: string
  /** 新增 tag 時公告的開頭，後面接上 tag 的文字，例如「Added Country Taiwan」 */
  tagAdded: string
  /** 刪除 tag 時公告的開頭，例如「Removed Country Taiwan」 */
  tagRemoved: string
  /** 就地編輯 tag 的值時，輸入框的名稱；後面接上 tag 的標題，例如「Edit Age」 */
  editTag: string
}

/** 鍵盤游標：上下鍵選到第幾個 option（-1 = 沒有）。左右鍵的位置由編輯中的 tag（editTagId）推出，不另外記 */
export interface KeydownModel {
  verticalIndex: number
}

// ====== Dropdown Status ======

export interface DropdownStatusEntry {
  isAllOptionSelected: boolean
  isDown: boolean
  isHidden?: boolean
  /** 使用者還能從這個 dropdown 再加一個值：沒設 hidden／disabled、標題沒停用，而且還有沒選過、沒停用的值（custom 一律算） */
  isSelectable: boolean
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
  isBeSearched: boolean
  /** option 自己、所屬 dropdown 或主元件設了 disabled */
  isDisabled: boolean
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
  /** option 的內容（default slot），tag 直接渲染它 */
  content: OptionContent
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

/** `pushTag()` 的參數 */
export interface PushTagInput {
  /** dropdown 的 value；省略時用正在選取中的 dropdown，都沒有就建立沒有 key 的 tag */
  key?: string | null
  value: string
  /** 運算子；省略時用正在選取中已選的，再沒有就用該 dropdown 的第一個 */
  operator?: string | null
  /** 值的顯示 HTML（開發者提供，會以 v-html 渲染；不要放使用者輸入）。沒有時以純文字顯示 value */
  html?: string | null
  /** 標題的顯示 HTML（開發者提供，會以 v-html 渲染）；沒有時用 dropdown 的標題 */
  titleHtml?: string | null
  /** 加到 tag 上的 class（字串或陣列，同 data mode）；沒有時用 dropdown 的 class */
  class?: string | string[]
  /** 之後可以在 tag 上直接輸入改寫值 */
  custom?: boolean
  /** tag 顯示 value 的純文字，而不是 `html` */
  displayValue?: boolean
  /**
   * 強制模式：不看給使用者操作的限制（disabled、loading、dropdown-loading、`creatable`）照樣新增。
   * 預設和使用者點選一樣受這些限制；重複的 tag、沒有值仍不新增
   */
  force?: boolean
}

// ====== Processed Options ======

export interface ProcessedDropdown {
  disabled: boolean
  divided: boolean
  displayAll: boolean
  hidden: boolean
  custom: boolean
  value: string
  class?: string | string[]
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
  class?: string | string[]
  html?: string
}

// ====== Options Input ======

export type OptionsInput = Record<string, (string | OptionInputObject)[]> | DropdownInputObject[]

export interface OptionInputObject {
  title?: boolean
  displayValue?: boolean
  disabled?: boolean
  divided?: boolean
  /** 掛載時自動選取（只套用一次；之後改成 true、清掉 tag 都不會再選取）。v-model 有值時不生效 */
  selected?: boolean
  value?: string
  /** 顯示的內容，以 HTML 渲染（開發者提供；不要放使用者輸入）。沒有時以純文字顯示 value */
  html?: string
  /** 加到 option 元素上的 class（字串或陣列，同 Vue 的 `:class`）；不會帶到 tag 上 */
  class?: string | string[]
}

export interface DropdownInputObject {
  disabled?: boolean
  divided?: boolean
  displayAll?: boolean
  hidden?: boolean
  custom?: boolean
  value?: string
  /** 加到 dropdown 元素上的 class（字串或陣列，同 Vue 的 `:class`）；也會套用到從這個 dropdown 建立的 tag 上 */
  class?: string | string[]
  operators?: OperatorInput[]
  values: (string | OptionInputObject)[]
}

// ====== Component Props ======

/** 同一個 key 能不能重複選：null（預設，點 OR 後才能）、'OR'（一律可以）、'AND'（一律不行）。1.x 的預設值空字串仍視同 null */
export type Conjunction = 'OR' | 'AND' | null

/** 元件內部目前的選項顯示模式：props 的 conjunction，或使用者在系統選單點的 OR；'' = 預設（null） */
export type ConjunctionMode = '' | 'OR' | 'AND'

/** tag 的刪除鈕：'always' 一律顯示、'edit' 編輯中才顯示、'none' 不顯示 */
export type DeleteIconMode = 'always' | 'edit' | 'none'

/** tag 的位置：'inline'（預設，和輸入框同一列）、'top'、'bottom'。1.x 的預設值空字串仍視同 'inline' */
export type TagPosition = 'inline' | 'top' | 'bottom'

/** `<v-tags-multiselect>` 的 props */
export interface VTagsMultiselectProps {
  /** v-model：tag 陣列；`groupByKey` 時為 `{ key: values[] }` */
  modelValue?: ModelValue
  /** v-model 改用 1.x 的 `{ key: values[] }` 格式（無法得知 tag 順序、會遺失運算子） */
  groupByKey?: boolean
  disabled?: boolean
  loading?: boolean
  dropdownLoading?: boolean
  /** 可以用輸入框的文字搜尋 option */
  searchable?: boolean
  transition?: boolean
  /** 可以在輸入框直接建立沒有 key 的 tag */
  creatable?: boolean
  clearable?: boolean
  /** 同 key（＋運算子）的值合併成一個 tag 顯示 */
  merge?: boolean
  keyboard?: boolean
  conjunction?: Conjunction
  deleteIcon?: DeleteIconMode
  tagPosition?: TagPosition
  debugLog?: boolean
  placeholders?: Partial<PlaceholdersModel>
  /** 同 `placeholders.initial` */
  placeholder?: string
  ariaLabels?: Partial<AriaLabelsModel>
  /** data mode：用資料產生 dropdown／option */
  options?: OptionsInput
}

/** 套用預設值之後的 props（內部使用） */
export type AppProps = Required<Omit<VTagsMultiselectProps, 'modelValue'>> &
  Pick<VTagsMultiselectProps, 'modelValue'>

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

/** `<v-tag-dropdown>` 的 props */
export type VTagDropdownProps = Partial<Omit<VDropdownPropsType, 'system'>>

/** `<v-tag-option>` 的 props */
export type VTagOptionProps = Partial<VOptionPropsType>

// ====== Tag component props ======
// tag/main.vue 的 tag prop 可能是 TagModel（未合併）或 TagsGroupByKeyModel（合併後），
// Vue template 無法有效 narrow union type，因此使用合併介面。
export interface TagComponentProp {
  id?: number
  key: string | null
  value?: string | null
  valueElm?: string | null
  titleElm: string | null
  titleContent?: OptionContent | null
  valueContent?: OptionContent | null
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
  valueContent: OptionContent | null
  custom: boolean
  displayValue: boolean
}

// ====== Emits ======

/** `status` 事件陣列裡的值 */
export type StatusValue =
  'disabled' | 'loading' | 'searching' | 'editing' | 'selecting' | 'finish' | 'select-done'

/**
 * `remove-tag` 事件的值：被刪掉的 tag，格式與 v-model 陣列的元素相同（含運算子）。
 * 只在使用者刪除 tag 時送出（刪除鈕、Backspace、清空 tag 的值）；清除鈕（送 `clear`）、
 * `clearTags()`、`initialize()` 與外部設 v-model 都不送，要掌握每次變動請看 v-model
 */
export type RemovedTag = TagToken

/**
 * `selecting-tag` 事件的值：正在選取（已選標題、還沒完成）或正在編輯的 tag，格式接近 v-model 的元素；
 * 結束時送 `{}`。和其他事件一樣只送純值，不含 HTML
 */
export interface SelectingTag {
  key: string
  /** null = 還在選運算子 */
  operator: string | null
  /** null = 還沒選值；編輯 tag 時是原本的值 */
  value: string | null
  /** 值是使用者自行輸入的（同 v-model 的 `custom`） */
  custom?: boolean
}

export type VTagsMultiselectEmits = {
  'update:modelValue': [value: ModelValue]
  focus: []
  blur: []
  clear: []
  status: [value: StatusValue[]]
  'input-value': [value: string]
  'visible-change': [value: boolean]
  'remove-tag': [value: RemovedTag]
  'selecting-tag': [value: SelectingTag | Record<string, never>]
}

// ====== Slots ======

/** `<v-tags-multiselect>` 的 slots */
export interface VTagsMultiselectSlots {
  /** `<v-tag-dropdown>`／`<v-tag-option>` */
  default?: () => unknown
  /** 自訂 tag 值的顯示；對某個 tag 沒渲染任何東西時退回預設內容 */
  'tag-value'?: (props: { tag: TagToken }) => unknown
  /** merge 時值之間的符號（預設是逗號）；有給這個 slot 就換成它的內容 */
  'tag-separator'?: () => unknown
  loading?: () => unknown
  'dropdown-loading'?: () => unknown
  'option-undo'?: () => unknown
  'option-or'?: () => unknown
}

// ====== Expose ======

/** 主元件 `ref` 可呼叫的方法 */
export interface VTagsMultiselectExpose {
  /** 清掉所有 tag 並重新掛載 */
  initialize: () => void
  focus: () => void
  blur: () => void
  /** 清空輸入框的文字（不動 tag；清掉 tag 用 `clearTags()`） */
  clearInput: () => void
  /** 清掉所有 tag */
  clearTags: () => void
  pushTag: (tag: PushTagInput) => void
}

// 與 Vue defineEmits<T>() 回傳的型別結構相同，讓 composable 能接收 main.vue 的 emit
type UnionToIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (
  arg: infer I
) => void
  ? I
  : never

export type EmitFnOf<E extends Record<string, unknown[]>> = UnionToIntersection<
  { [K in keyof E]: (event: K, ...args: E[K]) => void }[keyof E]
>

export type AppEmit = EmitFnOf<VTagsMultiselectEmits>

// ====== Log ======

export type LogType = 'info' | 'warning' | 'success' | 'error' | 'method'
