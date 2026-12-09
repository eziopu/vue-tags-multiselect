export const ATTRIBUTES = {
  disabled: false,
  loading: false,
  dropdownLoading: false,
  searchable: true,
  transition: true,
  creatable: true,
  clearable: false,
  merge: true,
  keyboard: true,
  debugLog: false,
  groupByKey: false,
  options: {},
  conjunction: 'null',
  tagPosition: 'inline',
  deleteIcon: 'always',
  placeholder: '',
  placeholders: {
    initial: '',
    loading: 'Loading…',
    selectDone: 'All options selected',
    finish: 'Nothing more to add',
    tagValueRepeat: 'Already added'
  }
}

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
  pushTag: '(tag: object) => void'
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
  value: '',
  disabled: false,
  divided: false,
  displayAll: false,
  hidden: false,
  custom: false,
  operators: [],
  class: []
}

//------------------------------------------------------------------------------
// V_OPTION_PROPS
//------------------------------------------------------------------------------

export const V_OPTION_PROPS = {
  isDisplayForDemo: true, // for show code
  valueForDemo: '',
  value: '',
  title: false,
  displayValue: false,
  disabled: false,
  divided: false,
  selected: false,
  class: []
}
