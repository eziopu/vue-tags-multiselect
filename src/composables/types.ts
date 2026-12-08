// 主元件 composable 的 dep 型別。
// 一律從上游 composable 的回傳型別 Pick 出來，回傳值改名或改型別時這裡會直接報錯，
// 不需要手動同步。順序對應 main.vue 的呼叫順序。
import type useLog from './useLog'
import type usePreprocessedData from './usePreprocessedData'
import type useTag from './useTag'
import type useElInput from './useElInput'
import type useApp from './useApp'
import type useSystemOption from './useSystemOption'
import type useFlow from './useFlow'
import type useElDropdown from './useElDropdown'
import type useExposeSetTag from './useExposeSetTag'
import type useOptionRegistry from './useOptionRegistry'
import type useKeyboard from './useKeyboard'
import type useAria from './useAria'

type LogApi = ReturnType<typeof useLog>
type PreprocessedApi = ReturnType<typeof usePreprocessedData>
type TagApi = ReturnType<typeof useTag>
type ElInputApi = ReturnType<typeof useElInput>
type AppApi = ReturnType<typeof useApp>
type SystemOptionApi = ReturnType<typeof useSystemOption>
type FlowApi = ReturnType<typeof useFlow>
type ElDropdownApi = ReturnType<typeof useElDropdown>
type ExposeSetTagApi = ReturnType<typeof useExposeSetTag>
type OptionRegistryApi = ReturnType<typeof useOptionRegistry>
type KeyboardApi = ReturnType<typeof useKeyboard>
type AriaApi = ReturnType<typeof useAria>

export type UseProcessOptionsDeps = Pick<LogApi, 'log'>

export type UseTagDeps = Pick<LogApi, 'log' | 'log2' | 'log3'>

export type UseModelValueDeps = Pick<
  TagApi,
  'tags' | 'tagsGroupByKey' | 'setTagToTags' | 'editTagId'
> &
  Pick<PreprocessedApi, 'dropdownStatus'> &
  Pick<OptionRegistryApi, 'findOptionContent'> &
  Pick<LogApi, 'log'>

export type UseElInputDeps = Pick<TagApi, 'tags' | 'stashTag'> &
  Pick<PreprocessedApi, 'appIsLock' | 'appIsFinish' | 'isAllDropdownIsDown'>

export type UseAppDeps = Pick<ElInputApi, 'elInput' | 'elInputValue'> &
  Pick<TagApi, 'editTagId' | 'setStashTag'> &
  Pick<LogApi, 'log' | 'log2' | 'log3'>

export type UseFlowDeps = Pick<
  TagApi,
  'tags' | 'stashTag' | 'editTagId' | 'setStashTag' | 'setTagToTags' | 'updateTag'
> &
  Pick<AppApi, 'conjunction' | 'isORChosen' | 'init' | 'refocus' | 'appEnable'> &
  Pick<ElInputApi, 'elInputValue'> &
  Pick<PreprocessedApi, 'dropdownStatus'> &
  Pick<LogApi, 'log'>

export type UseSystemOptionDeps = Pick<TagApi, 'tagsGroupByTitle' | 'stashTag' | 'tagsGroupByKey'> &
  Pick<AppApi, 'conjunction' | 'isORChosen'> &
  Pick<FlowApi, 'phase' | 'isPicking'> &
  Pick<PreprocessedApi, 'dropdownStatus' | 'isAllDropdownIsDown'>

export type UseElDropdownDeps = Pick<AppApi, 'isActive' | 'elApp' | 'elControls'> &
  Pick<ElInputApi, 'elInputValue'> &
  Pick<TagApi, 'editTagId' | 'stashTag'> &
  Pick<PreprocessedApi, 'dropdownStatus' | 'isAllDropdownIsDown' | 'isAllDropdownIsHidden'> &
  Pick<SystemOptionApi, 'isUndoOptionVisible' | 'isORConjunctionOptionVisible'>

export type UseStatusDeps = Pick<ElInputApi, 'elInputValue'> &
  Pick<TagApi, 'isEditMode'> &
  Pick<ElDropdownApi, 'isElDropdownVisible'> &
  Pick<PreprocessedApi, 'appIsFinish' | 'isAllDropdownIsDown'> &
  Pick<LogApi, 'log'>

export type UseKeyboardDeps = { flow: FlowApi } & Pick<
  AppApi,
  'refocus' | 'isORChosen' | 'keydown' | 'elApp' | 'elTags' | 'init' | 'isActiveElementContainApp'
> &
  Pick<TagApi, 'tags' | 'stashTag' | 'setTagToTags' | 'deleteTags' | 'editTagId'> &
  Pick<ElInputApi, 'elInputValue'> &
  Pick<ElDropdownApi, 'elDropdown' | 'isElDropdownVisible' | 'dismissDropdown' | 'reopenDropdown'> &
  Pick<PreprocessedApi, 'appIsLock'> &
  Pick<SystemOptionApi, 'isUndoOptionVisible' | 'isORConjunctionOptionVisible'> &
  Pick<LogApi, 'log'>

export type UseClearableDeps = Pick<TagApi, 'tags' | 'tagsGroupByTitle' | 'isEditMode'> &
  Pick<ElInputApi, 'elInputValue'> &
  Pick<AppApi, 'init'> &
  Pick<LogApi, 'log'>

export type UseExposeSetTagDeps = Pick<PreprocessedApi, 'appIsLock' | 'dropdownStatus'> &
  Pick<
    TagApi,
    'isEditMode' | 'stashTag' | 'updateTag' | 'isDuplicateTag' | 'setStashTag' | 'setTagToTags'
  > &
  Pick<AppApi, 'refocus'> &
  Pick<FlowApi, 'finishTag'> &
  Pick<OptionRegistryApi, 'selectOption' | 'findTitleOption'> &
  Pick<LogApi, 'log' | 'log3'>

export type UseSyncTagHtmlDeps = Pick<TagApi, 'tags' | 'stashTag'> &
  Pick<PreprocessedApi, 'dropdownStatus'>

export type UseAriaDeps = Pick<KeyboardApi, 'keyboardActiveOption'>

export type UseAnnouncerDeps = Pick<TagApi, 'tags'> &
  Pick<AppApi, 'isActive'> &
  Pick<AriaApi, 'ariaLabels'>

export type UseExposeDeps = Pick<
  AppApi,
  'init' | 'isActive' | 'elAppFocus' | 'isActiveElementContainApp'
> &
  Pick<ElInputApi, 'elInputValue'> &
  Pick<TagApi, 'tags'> &
  Pick<ExposeSetTagApi, 'pushTag'>
