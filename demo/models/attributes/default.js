// 預設值一律從套件拿（元件執行期的 props 定義、src/models.ts），不在這裡另抄一份；
// 這裡只決定 demo 列出哪些、順序，以及 demo 自己的寫法（例如 conjunction 的 null 在 radio 上寫成 'null'）
import { VTagsMultiselect, VTagDropdown, VTagOption } from '../../../src/index'
import { getAriaLabelsModel, getPlaceholdersModel } from '../../../src/models'

/**
 * 元件某個 prop 的預設值（物件、陣列的預設值是工廠函式，每次呼叫拿一份新的）
 * @param {object} component - VTagsMultiselect、VTagDropdown、VTagOption
 * @param {string} name - camelCase 的 prop 名稱
 */
function propDefault(component, name) {
  const prop = component.props[name]
  if (!prop) throw new Error(`[demo] ${component.name ?? component.__name} has no prop "${name}"`)
  return typeof prop.default === 'function' ? prop.default() : prop.default
}

/** 從元件拿一組 prop 的預設值，保留 names 的順序 */
const propDefaults = (component, names) =>
  Object.fromEntries(names.map((name) => [name, propDefault(component, name)]))

export const ATTRIBUTES = {
  ...propDefaults(VTagsMultiselect, [
    'disabled',
    'loading',
    'dropdownLoading',
    'searchable',
    'transition',
    'creatable',
    'clearable',
    'merge',
    'keyboard',
    'debugLog',
    'groupByKey',
    'options'
  ]),
  // 預設值是 null；demo 的 radio 與屬性比對用字串 'null'
  conjunction: propDefault(VTagsMultiselect, 'conjunction') ?? 'null',
  ...propDefaults(VTagsMultiselect, ['tagPosition', 'deleteIcon', 'placeholder']),
  // placeholders 的預設值在 prop 上是 {}，各欄的預設文字由 getPlaceholdersModel 補
  placeholders: getPlaceholdersModel()
}

/** aria-labels 各欄的預設文字 */
export const ARIA_LABELS = getAriaLabelsModel()

export const ATTRIBUTE_ACCEPTED_VALUES = {
  deleteIcon: ['always', 'edit', 'none'],
  tagPosition: ['inline', 'top', 'bottom'],
  conjunction: ['null', 'OR', 'AND']
}

//------------------------------------------------------------------------------
// EVENTS
//------------------------------------------------------------------------------

export const EVENTS = {
  focus: '() => void',
  blur: '() => void',
  clear: '() => void',
  status: '(statuses: string[]) => void',
  inputValue: '(text: string) => void',
  visibleChange: '(visible: boolean) => void',
  removeTag: '(tag: TagToken) => void',
  selectingTag: '(tag: SelectingTag | {}) => void'
}

export const EVENTS_RETURN_VALUES = {
  status: ['disabled', 'loading', 'searching', 'editing', 'selecting', 'finish', 'select-done']
}

//------------------------------------------------------------------------------
// EXPOSES
//------------------------------------------------------------------------------

export const EXPOSES = {
  focus: '() => void',
  blur: '() => void',
  clearInput: '() => void',
  clearTags: '() => void',
  initialize: '() => void',
  pushTag: '(tag: PushTagInput) => boolean'
}

export const EXPOSES__PUSHTAG_PARAMETER = {
  key: 'null',
  value: 'null',
  html: 'null',
  titleHtml: 'null',
  class: '',
  custom: false,
  displayValue: false,
  operator: 'null',
  force: false
}

//------------------------------------------------------------------------------
// SLOTS
//------------------------------------------------------------------------------

const demo__loading = '<div class="demo__loading"><i class="demo__loading--icon"></i></div>'
export const SLOTS = {
  'v-tag-dropdown': '',
  'v-tag-option': '',
  tagSeparator: ',',
  loading: demo__loading,
  dropdownLoading: demo__loading,
  optionUndo: '<i class="demo__arrow-left"></i> Undo',
  optionOr: 'OR'
}

//------------------------------------------------------------------------------
// V_DROPDOWN_PROPS
//------------------------------------------------------------------------------

export const V_DROPDOWN_PROPS = {
  isDisplayForDemo: true, // for show code
  ...propDefaults(VTagDropdown, [
    'value',
    'disabled',
    'divided',
    'displayAll',
    'hidden',
    'custom',
    'operators'
  ]),
  class: []
}

//------------------------------------------------------------------------------
// V_OPTION_PROPS
//------------------------------------------------------------------------------

export const V_OPTION_PROPS = {
  isDisplayForDemo: true, // for show code
  valueForDemo: '',
  ...propDefaults(VTagOption, ['value', 'title', 'displayValue', 'disabled', 'divided', 'selected']),
  class: []
}
