// 把 GeneralDemo（以及遊樂場）目前的設定組成使用者實際會寫的模板：
// 屬性用 kebab-case、字串是靜態屬性、true 只寫名稱、其他值用 v-bind，只列出和預設值不同的屬性
import { ATTRIBUTES, SLOTS } from '@models/attributes/default.js'
import { toKebabCase } from '../../../utils.js'
import { escapeAttribute, indent, toJs } from '../code-block/code.js'

/**
 * 一個屬性寫成模板上的樣子；物件值換行時從第 0 層縮排起算，放進標籤時再用 indent() 整段縮排
 * @param {string} name - camelCase 名稱
 * @param {unknown} value
 */
export function attribute(name, value) {
  const attr = toKebabCase(name)
  if (value === true) return attr
  if (typeof value === 'string') return `${attr}="${escapeAttribute(value)}"`
  return `:${attr}="${escapeAttribute(toJs(value, { quote: 'single' }))}"`
}

const isFilled = (value) => value !== '' && value !== undefined && value !== null

// demo 的控制項可能給字串 'true'／'false'
const normalize = (key, value) => {
  if (typeof ATTRIBUTES[key] === 'boolean' && typeof value === 'string') return value !== 'false'
  return value
}

/**
 * <v-tags-multiselect> 上和預設值不同的屬性
 * @param {object} app - 屬性值（camelCase）
 * @return {string[]}
 */
export function appAttributes(app) {
  const attributes = []
  Object.entries(ATTRIBUTES).forEach(([key, defaultValue]) => {
    if (key === 'placeholders') return
    const value = normalize(key, app[key])
    if (key === 'options') {
      if (value && Object.keys(value).length !== 0) attributes.push(':options="options"')
      return
    }
    // conjunction 的預設值在 demo 裡寫成字串 'null'
    if (value === defaultValue || value === undefined || value === 'null') return
    attributes.push(attribute(key, value))
  })

  const placeholders = Object.fromEntries(
    Object.entries(ATTRIBUTES.placeholders).filter(
      ([key, defaultValue]) =>
        isFilled(app.placeholders?.[key]) && app.placeholders[key] !== defaultValue
    ).map(([key]) => [key, app.placeholders[key]])
  )
  if (Object.keys(placeholders).length !== 0) attributes.push(attribute('placeholders', placeholders))
  return attributes
}

/**
 * 和預設內容不同的 slot
 * @param {object} slots - slot 內容（camelCase 名稱 → HTML）
 * @return {string[]}
 */
export function appSlots(slots) {
  return Object.entries(SLOTS)
    .filter(([key, defaultValue]) => isFilled(slots[key]) && slots[key] !== defaultValue)
    .map(([key]) =>
      [`<template #${toKebabCase(key)}>`, `  <span>${slots[key]}</span>`, '</template>'].join('\n')
    )
}

/**
 * <v-tags-multiselect> 的開頭標籤
 * @param {string[]} attributes - v-model 以外的屬性
 * @param {string[]} first - 放在最前面的屬性
 */
export function openTag(attributes, first = ['v-model="result"']) {
  const all = [...first, ...attributes]
  const line = `<v-tags-multiselect ${all.join(' ')}>`
  // 放得下一行就寫一行，否則一個屬性一行
  if (line.length <= 60 && !line.includes('\n')) return line
  return ['<v-tags-multiselect', ...all.map((item) => indent(item)), '>'].join('\n')
}

const DROPDOWNS = {
  country: { title: 'Country', icon: 'fa-flag' },
  name: { title: 'Name', icon: 'fa-user' },
  remark: { title: 'Remark', icon: 'fa-sticky-note' }
}
const REMARK_ICONS = { yes: 'fa-check', no: 'fa-close' }

const booleans = (props, names) =>
  names.filter((name) => props[name]).map((name) => ` ${toKebabCase(name)}`).join('')

const valueAttribute = (value) => (isFilled(value) ? ` value="${escapeAttribute(value)}"` : '')

function optionCode(key, option, index, t) {
  const props =
    valueAttribute(option.value) +
    booleans(option, ['title', 'displayValue', 'disabled', 'divided', 'selected'])

  let content
  if (index === 0) {
    content = `<i class="fa ${DROPDOWNS[key].icon}"></i> ${t(`ui.general.${DROPDOWNS[key].title}`)}`
  } else if (key === 'remark') {
    content = `<i class="fa ${REMARK_ICONS[option.valueForDemo]}"></i>`
  } else {
    content = t(`ui.data.${key}.${option.valueForDemo}`)
  }
  return [`<v-tag-option${props}>`, `  ${content}`, '</v-tag-option>'].join('\n')
}

function dropdownCode(key, dropdown, options, t) {
  const props =
    valueAttribute(dropdown.value) +
    booleans(dropdown, ['disabled', 'divided', 'displayAll', 'hidden', 'custom'])
  return [
    `<v-tag-dropdown${props}>`,
    ...options.map((option, index) => indent(optionCode(key, option, index, t))),
    '</v-tag-dropdown>'
  ].join('\n')
}

/**
 * GeneralDemo 的完整模板
 * @param {{ app: object, slots: object, dropdown: object, option: object, t: Function }} settings
 *   app／slots／dropdown／option 是 package-attributes mixin 合併後的設定，t 是 vue-i18n 的翻譯函式
 * @return {string}
 */
export function generalDemoCode({ app, slots, dropdown, option, t }) {
  const blocks = []
  const slotBlocks = appSlots(slots)
  if (slotBlocks.length !== 0) blocks.push(slotBlocks.map((block) => indent(block)).join('\n'))

  Object.keys(DROPDOWNS).forEach((key) => {
    if (!dropdown[key].isDisplayForDemo) return
    blocks.push(indent(dropdownCode(key, dropdown[key], option[key], t)))
  })

  const attributes = appAttributes(app)
  const open = openTag(attributes)
  // data mode（只用 options、沒有子元件）寫成自閉合標籤
  if (blocks.length === 0 && attributes.includes(':options="options"')) {
    return open.endsWith('\n>') ? `${open.slice(0, -1)}/>` : `${open.slice(0, -1)} />`
  }

  let body = blocks.join('\n\n')
  // 沒列出全部的 dropdown 時，用 ... 表示其他內容
  if (!dropdown.remark.isDisplayForDemo) body += `${body ? '\n' : ''}  ...`
  return [open, body, '</v-tags-multiselect>'].join('\n')
}
