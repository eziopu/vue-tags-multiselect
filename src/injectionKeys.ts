import type { DeepReadonly, InjectionKey, Ref } from 'vue'
import type {
  TagModel,
  TagValueComponentProp,
  KeydownModel,
  PlaceholdersModel,
  AriaLabelsModel,
  DropdownStatusMap,
  OptionHandle,
  OptionStatusMap,
  OperatorOption,
  AppProps,
  VDropdownPropsType
} from './types'

// === useLog ===
export const logKey: InjectionKey<(...args: string[]) => void> = Symbol('log')
export const log2Key: InjectionKey<(content: string) => void> = Symbol('log2')
export const log3Key: InjectionKey<(content: string, parameter: unknown) => void> = Symbol('log3')

// 子元件只讀的狀態一律以 readonly 提供；要改狀態請呼叫主元件提供的函式（直接改會在 dev 印警告）

// === useTag ===
export const appTagsKey: InjectionKey<DeepReadonly<TagModel[]>> = Symbol('appTags')
export const appStashTagKey: InjectionKey<DeepReadonly<TagModel>> = Symbol('appStashTag')
export const appSetStashTagKey: InjectionKey<(item?: Partial<TagModel>) => void> =
  Symbol('appSetStashTag')
export const appSetTagToTagsKey: InjectionKey<(item?: Partial<TagModel>) => boolean> =
  Symbol('appSetTagToTags')
/** 更新編輯中的 tag（暫存 tag 會跟著同步） */
export const appUpdateTagKey: InjectionKey<(item: Partial<TagModel>, id?: number) => boolean> =
  Symbol('appUpdateTag')
export const appDeleteTagsKey: InjectionKey<(ids: number[]) => void> = Symbol('appDeleteTags')
export const appIsDuplicateTagKey: InjectionKey<
  (keyName: string | null, value: string | null, operator?: string | null) => boolean
> = Symbol('appIsDuplicateTag')
export const appIsDuplicateTagByKeyKey: InjectionKey<(keyName: string) => boolean> =
  Symbol('appIsDuplicateTagByKey')
/** 編輯中 tag 的 id；-1 = 沒有在編輯 */
export const appEditTagIdKey: InjectionKey<Readonly<Ref<number>>> = Symbol('appEditTagId')

// === useApp ===
export const appPropsKey: InjectionKey<Readonly<AppProps>> = Symbol('appProps')
export const appConjunctionKey: InjectionKey<Readonly<Ref<string>>> = Symbol('appConjunction')
/** 使用者在系統選單點了 OR（conjunction 為 null 時）；props 固定的 OR 不算 */
export const appIsORChosenKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('appIsORChosen')
export const appKeydownKey: InjectionKey<DeepReadonly<KeydownModel>> = Symbol('appKeydown')
export const appElInputValueKey: InjectionKey<Readonly<Ref<string>>> = Symbol('appElInputValue')
export const appIsEnableKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('appIsEnable')
/** 點 tag 的值進入編輯 */
export const appStartEditTagKey: InjectionKey<(tag: TagValueComponentProp) => void> =
  Symbol('appStartEditTag')
export const appIsActiveToFalseKey: InjectionKey<() => void> = Symbol('appIsActiveToFalse')
export const appEnableKey: InjectionKey<() => void> = Symbol('appEnable')
export const appReFocusKey: InjectionKey<(from?: string) => void> = Symbol('appReFocus')
export const appBlurKey: InjectionKey<() => void> = Symbol('appBlur')
export const appNextReFocusDontInitKey: InjectionKey<() => void> = Symbol('appNextReFocusDontInit')
export const isActiveElementContainAppKey: InjectionKey<() => boolean> = Symbol(
  'isActiveElementContainApp'
)

// === usePreprocessedData ===
/** 各 dropdown 以 value 為 key 註冊自己的狀態；每個 dropdown 只寫自己那一筆 */
export const appDropdownStatusKey: InjectionKey<DropdownStatusMap> = Symbol('appDropdownStatus')
export const appIsLockKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('appIsLock')
/** 鍵盤 Enter 選 option 時，略過一次 tag 輸入框的 blur 檢查；回傳是否要略過並重設 */
export const appConsumePassTagInputBlurKey: InjectionKey<() => boolean> = Symbol(
  'appConsumePassTagInputBlur'
)

// === useOptionRegistry ===
export const appRegisterOptionKey: InjectionKey<(handle: OptionHandle) => () => void> =
  Symbol('appRegisterOption')
/** 請指定的 option 選取（與使用者點選相同）；找不到回傳 false */
export const appSelectOptionKey: InjectionKey<
  (key: string, value: string, operator?: string | null) => boolean
> = Symbol('appSelectOption')

// === useModelValue ===
/** 父層 v-model 有值：option 的 selected 不生效（比照原生 `<select v-model>`，以 v-model 為準） */
export const appHasModelValueKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('appHasModelValue')

// === useElInput ===
export const appPlaceholdersKey: InjectionKey<Readonly<Ref<PlaceholdersModel>>> =
  Symbol('appPlaceholders')

// === useAria ===
export const appAriaLabelsKey: InjectionKey<Readonly<Ref<AriaLabelsModel>>> =
  Symbol('appAriaLabels')
/** 透過元件的 live region 念一段文字給螢幕閱讀器（useAnnouncer） */
export const appAnnounceKey: InjectionKey<(message: string) => void> = Symbol('appAnnounce')

// === useSystemOption ===
export const appIsUndoOptionVisibleKey: InjectionKey<Readonly<Ref<boolean>>> =
  Symbol('appIsUndoOptionVisible')
export const appIsORConjunctionOptionVisibleKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol(
  'appIsORConjunctionOptionVisible'
)

// === useKeyboard ===
/** fromTagInput：tag 輸入框的游標已到頭，把左右鍵轉給主元件切換 tag */
export const appHandleKeydownKey: InjectionKey<
  (event: KeyboardEvent, options?: { fromTagInput?: boolean }) => Promise<void>
> = Symbol('appHandleKeydown')
/** 鍵盤上下選到的 option 元素；option 依此顯示 hover 樣式 */
export const appKeyboardActiveOptionKey: InjectionKey<Readonly<Ref<HTMLElement | null>>> =
  Symbol('appKeyboardActiveOption')

// === v-dropdown composable ===
export const dropdownPropsKey: InjectionKey<Readonly<VDropdownPropsType>> = Symbol('dropdownProps')
export const dropdownIsDownKey: InjectionKey<Ref<boolean>> = Symbol('dropdownIsDown')
export const dropdownDisplayAllKey: InjectionKey<Ref<boolean>> = Symbol('dropdownDisplayAll')
export const dropdownGetTitleInnerHTMLKey: InjectionKey<Ref<string | null>> = Symbol(
  'dropdownGetTitleInnerHTML'
)
export const dropdownClassListKey: InjectionKey<Ref<string[]>> = Symbol('dropdownClassList')
// dropdown 裡的內容（option 的 slot 內容）每變動一次加 1；option 的 innerHTML 讀它，不必每個 option 各掛一個 MutationObserver
export const dropdownContentVersionKey: InjectionKey<Readonly<Ref<number>>> =
  Symbol('dropdownContentVersion')
export const dropdownIsAnyOptionBeSearchedKey: InjectionKey<Ref<boolean>> = Symbol(
  'dropdownIsAnyOptionBeSearched'
)
export const dropdownOptionStatusKey: InjectionKey<OptionStatusMap> = Symbol('dropdownOptionStatus')
export const dropdownOperatorsKey: InjectionKey<Ref<OperatorOption[]>> = Symbol('dropdownOperators')
