import {
  ATTRIBUTES,
  ATTRIBUTE_ACCEPTED_VALUES,
  EVENTS,
  EVENTS_RETURN_VALUES,
  EXPOSES,
  EXPOSES__PUSHTAG_PARAMETER,
  SLOTS,
  V_DROPDOWN_PROPS,
  V_OPTION_PROPS
} from './default'

const clear_value = (input) => {
  Object.keys(input).forEach((key) => {
    input[key].value = ''
  })
  return input
}

const clear_value_add_is_required = (input) => {
  Object.keys(input).forEach((key) => {
    input[key].isRequired = key == 'value'
    input[key].value = ''
  })
  return input
}

function get_type(input) {
  if (Array.isArray(input)) return 'Array'
  const type = typeof input

  if (type == 'string' && input.includes('=>')) {
    return 'Function'
  }
  return type.charAt(0).toUpperCase() + type.slice(1)
}

function to_object(input, inputValue = input, supplyInputs = []) {
  return {
    type: get_type(input),
    default: input,
    value: inputValue,
    acceptedValues: supplyInputs
  }
}

function to_detail_attributes(obj, supplyObj = {}) {
  const result = {}
  for (const key in obj) {
    const value = obj[key]
    result[key] =
      typeof value === 'object' && Array.isArray(value) != true && value !== null
        ? to_detail_attributes(value)
        : to_object(value, value, supplyObj[key])
  }
  return result
}

//------------------------------------------------------------------------------
// ATTRIBUTES
//------------------------------------------------------------------------------

export const GET_ATTRIBUTES_DETAIL = () => {
  let result = to_detail_attributes(ATTRIBUTES, ATTRIBUTE_ACCEPTED_VALUES)
  result.placeholders = clear_value(result.placeholders)
  return result
}

//------------------------------------------------------------------------------
// EVENTS
//------------------------------------------------------------------------------
export const GET_EVENTS_DETAIL = () => {
  let result = to_detail_attributes(EVENTS, EVENTS_RETURN_VALUES)

  Object.keys(result).forEach((key) => {
    result[key].value = EVENT_INITIAL_VALUES[key] ?? null
  })

  return result
}

// /play 顯示的初始值。依事件名稱指定，不從 EVENTS 的說明文字推：說明一改，初始值就跟著變
// （selectingTag 變成 null，/play 讀 `.key` 時就丟 TypeError）
const EVENT_INITIAL_VALUES = {
  // 只計次數
  focus: 0,
  blur: 0,
  clear: 0,
  inputValue: '',
  // 事件送的是物件：/play 的 watcher 會讀 selectingTag.value.key
  removeTag: {},
  selectingTag: {}
}

//------------------------------------------------------------------------------
// EXPOSES
//------------------------------------------------------------------------------

export const GET_EXPOSES_DETAIL = () => {
  return clear_value(to_detail_attributes(EXPOSES))
}

export const GET_EXPOSES__PUSHTAG_PARAMETER_DETAIL = () => {
  return clear_value_add_is_required(to_detail_attributes(EXPOSES__PUSHTAG_PARAMETER))
}

//------------------------------------------------------------------------------
// SLOTS
//------------------------------------------------------------------------------

export const GET_SLOTS_DETAIL = () => {
  return clear_value(to_detail_attributes(SLOTS))
}

//------------------------------------------------------------------------------
// V_DROPDOWN_PROPS
//------------------------------------------------------------------------------

export const GET_V_DROPDOWN_PROPS_DETAIL = () => {
   
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { isDisplayForDemo, ...rest } = V_DROPDOWN_PROPS
  return clear_value_add_is_required(to_detail_attributes(rest))
}

//------------------------------------------------------------------------------
// V_OPTION_PROPS
//------------------------------------------------------------------------------

export const GET_V_OPTION_PROPS_DETAIL = () => {

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { isDisplayForDemo, valueForDemo, ...rest } = V_OPTION_PROPS
  return clear_value_add_is_required(to_detail_attributes(rest))
}

// class 同 Vue 的 :class，字串或陣列都可以，沒有預設值
function set_class_type(result) {
  result.class.type = 'String | Array'
  result.class.default = ''
  return result
}

//------------------------------------------------------------------------------
// DATA_MODE_PROPS
//------------------------------------------------------------------------------

export const GET_DATA_MODE_V_DROPDOWN_PROPS_DETAIL = () => {

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { isDisplayForDemo, ...rest } = V_DROPDOWN_PROPS
  rest.values = []
  const result = clear_value_add_is_required(to_detail_attributes(rest))
  result.values.isRequired = true
  set_class_type(result)
  return result
}

export const GET_DATA_MODE_V_OPTION_PROPS_DETAIL = () => {

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { isDisplayForDemo, valueForDemo, ...rest } = V_OPTION_PROPS
  rest.html = '' // HTML 字串（沒有預設值）
  return set_class_type(clear_value_add_is_required(to_detail_attributes(rest)))
}
