import type { DeepReadonly, InjectionKey } from 'vue'
import type {
  TagModel,
  KeydownModel,
  PlaceholdersModel,
  AriaLabelsModel,
  DropdownStatusMap,
  OptionHandle,
  OptionStatusMap,
  OperatorOption,
  OptionContent,
  AppProps,
  ConjunctionMode,
  LogType,
  VDropdownPropsType
} from './types'
import type { Phase } from './composables/useFlow'

// 主元件給子元件（dropdown、option、tag）的東西只有一個 context；dropdown 給自己的 option 另一個。
// 子元件讀 state（唯讀，直接改會在 dev 印警告），要改狀態一律呼叫 actions

// ============== 主元件 → 子元件 ==============

/** 子元件讀得到的主元件狀態（provide 時是 readonly reactive，ref 已展開，直接讀值） */
export interface AppState {
  tags: TagModel[]
  /** 已選標題、還沒選完的 tag；編輯中時是編輯中的 tag */
  stashTag: TagModel
  /** 編輯中 tag 的 id；-1 = 沒有在編輯 */
  editTagId: number
  phase: Phase
  /** props 的 conjunction（隨時生效），或使用者在系統選單點的 OR；'' = 預設 */
  conjunction: ConjunctionMode
  /** 使用者在系統選單點了 OR（conjunction 為 null 時）；props 固定的 OR 不算 */
  isORChosen: boolean
  keydown: KeydownModel
  /** 主輸入框的字（搜尋用） */
  inputValue: string
  /** 使用者操作過元件（之後程式才會把焦點移回主輸入框） */
  isEnable: boolean
  /** disabled、loading 或 dropdown-loading */
  isLock: boolean
  /** 父層 v-model 有值：option 的 selected 不生效（比照原生 `<select v-model>`） */
  hasModelValue: boolean
  placeholders: PlaceholdersModel
  ariaLabels: AriaLabelsModel
  isUndoOptionVisible: boolean
  isORConjunctionOptionVisible: boolean
  /** 鍵盤上下選到的 option 元素；option 依此顯示 hover 樣式 */
  keyboardActiveOption: HTMLElement | null
}

/** 子元件改主元件狀態的入口 */
export interface AppActions {
  /** 點了一個 option：編輯中改寫 tag、標題成為暫存 tag、值完成 tag（useFlow） */
  applyOptionTag: (tag: TagModel) => void
  /** 正在用 option 改寫編輯中的 tag（tag 輸入框這時失焦不寫回） */
  isApplyingOptionToEdit: () => boolean
  /** 點 tag 的值進入編輯 */
  /** 進入編輯指定 id 的 tag */
  startEdit: (id: number) => void
  /** 改 tag 的值；預設改編輯中的 tag（暫存 tag 會跟著同步） */
  updateTag: (item: Partial<TagModel>, id?: number) => boolean
  deleteTags: (ids: number[]) => void
  isDuplicateTag: (
    keyName: string | null,
    value: string | null,
    operator?: string | null
  ) => boolean
  isDuplicateTagByKey: (keyName: string) => boolean
  /** 程式把焦點移回主輸入框（會重設進行中的狀態） */
  refocus: () => void
  /** 主元件的失焦檢查（延遲後焦點不在元件內就關閉、重設） */
  blur: () => void
  /** 元件不再是操作中（關閉選單），不重設狀態 */
  deactivate: () => void
  /** 焦點在元件內 */
  isFocusInside: () => boolean
  /** 主元件的鍵盤處理；fromTagInput：tag 輸入框的游標已到頭，把左右鍵轉給主元件切換 tag */
  handleKeydown: (event: KeyboardEvent, options?: { fromTagInput?: boolean }) => Promise<void>
  /** option 註冊自己的選取函式；回傳取消註冊 */
  registerOption: (handle: OptionHandle) => () => void
  /** 某個 option 的內容（value 為 null 時是標題 option）；找不到為 null */
  findOptionContent: (key: string, value: string | null) => OptionContent | null
  /** 請指定的 option 選取（與使用者點選相同）；找不到回傳 false */
  selectOption: (key: string, value: string, operator?: string | null) => boolean
  /** 透過元件的 live region 念一段文字給螢幕閱讀器 */
  announce: (message: string) => void
}

export interface AppLogger {
  /** debugLog：`method` 在做什麼（通常是函式名稱），`context` 是訊息 */
  log: (method: string, context: string, type?: LogType) => void
  log2: (content: string) => void
  log3: (content: string, parameter: unknown) => void
}

export interface AppContext {
  props: Readonly<AppProps>
  state: DeepReadonly<AppState>
  /** 各 dropdown 以 value 為 key 註冊自己的狀態；每個 dropdown 只寫自己那一筆 */
  dropdownStatus: DropdownStatusMap
  actions: AppActions
  logger: AppLogger
}

export const appContextKey: InjectionKey<AppContext> = Symbol('vTagsMultiselect')

// ============== dropdown → 自己的 option ==============

export interface DropdownState {
  /** 這個 dropdown 選完了（沒有可再選的值） */
  isDone: boolean
  /** 不必搜尋就列出值（沒有標題的 dropdown 一律是） */
  displayAll: boolean
  /** 標題 option 的 HTML；沒有標題時為 null */
  titleHtml: string | null
  /** 使用者加在 dropdown 上的 class（新 tag 會帶上） */
  classList: string[]
  /** dropdown 裡的內容（option 的 slot 內容）每變動一次加 1；option 的 innerHTML 讀它，不必每個 option 各掛一個 MutationObserver */
  contentVersion: number
  isAnyOptionSearchMatched: boolean
  operators: OperatorOption[]
  /** 這個 dropdown 已選的「運算子＋值」（`selectedSignature()`）；option 查它判斷自己有沒有被選，不必各自掃過全部 tag */
  selectedTags: ReadonlySet<string>
  /** 這個 dropdown 的 key 已經有 tag */
  isKeyUsed: boolean
}

export interface DropdownContext {
  props: Readonly<VDropdownPropsType>
  state: DeepReadonly<DropdownState>
  /** 各 option 寫入自己的狀態 */
  optionStatus: OptionStatusMap
}

export const dropdownContextKey: InjectionKey<DropdownContext> = Symbol('vTagDropdown')
