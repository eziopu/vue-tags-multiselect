import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from './helpers'

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="age" custom>
    <v-tag-option title>Age</v-tag-option>
    <v-tag-option value="18">18</v-tag-option>
  </v-tag-dropdown>
`

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * 在 el 上按 Esc（會冒泡、可取消），回傳事件與外層（document）有沒有收到：
 * 元件處理了 Esc 就要 preventDefault 並停止冒泡，外層的對話框才不會跟著關閉
 */
async function pressEscape(el: Element, init: KeyboardEventInit = {}) {
  let reachedDocument = false
  const listener = () => (reachedDocument = true)
  document.addEventListener('keydown', listener)
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
    ...init
  })
  el.dispatchEvent(event)
  await flushPromises()
  document.removeEventListener('keydown', listener)
  return { prevented: event.defaultPrevented, reachedDocument }
}

describe('Esc（WAI-ARIA combobox）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const expanded = () => ms.input.attributes('aria-expanded')
  const visibleChanges = () => (ms.app.emitted('visible-change') ?? []).map((args) => args[0])

  it('選單開著：關閉選單，輸入的字與已選的標題保留；Esc 不再往外傳', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.type('Ja')
    expect(expanded()).toBe('true')

    const result = await pressEscape(ms.input.element)

    expect(expanded()).toBe('false')
    expect(visibleChanges().slice(-1)).toEqual([false])
    expect(ms.input.element.value).toBe('Ja')
    expect(ms.stash()).toBe('Country')
    expect(result).toEqual({ prevented: true, reachedDocument: false })
  })

  it('關掉後：上下鍵再打開並選到第一個 option', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await pressEscape(ms.input.element)
    expect(expanded()).toBe('false')

    await ms.press('ArrowDown')
    expect(expanded()).toBe('true')
    expect(ms.input.attributes('aria-activedescendant')).toBe(ms.option('Country').attributes('id'))
  })

  it('關掉後：打字或點元件再打開', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await pressEscape(ms.input.element)

    await ms.type('Coun')
    expect(expanded()).toBe('true')

    await pressEscape(ms.input.element)
    expect(expanded()).toBe('false')
    await ms.input.trigger('click')
    expect(expanded()).toBe('true')
  })

  it('關掉後失焦再回來，選單照常打開', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await pressEscape(ms.input.element)

    ms.input.element.blur()
    // 失焦判斷在 APP_INPUT_BLUR（200ms）之後
    await sleep(250)
    expect(ms.app.emitted('blur')).toBeTruthy()
    await ms.focus()
    expect(expanded()).toBe('true')
  })

  it('選單已關：再按一次清掉輸入的字與進行中的 tag，已完成的 tag 不動，選單維持關閉', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Age')
    await ms.type('2')
    await pressEscape(ms.input.element)

    const result = await pressEscape(ms.input.element)

    expect(ms.input.element.value).toBe('')
    expect(ms.stash()).toBeNull()
    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(expanded()).toBe('false')
    expect(result).toEqual({ prevented: true, reachedDocument: false })
  })

  it('沒有可做的事（選單已關、沒有字、沒有進行中的 tag）：不攔截，Esc 照常往外傳', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await pressEscape(ms.input.element)

    const result = await pressEscape(ms.input.element)

    expect(result).toEqual({ prevented: false, reachedDocument: true })
  })

  it('輸入法組字中的 Esc 交給輸入法', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()

    const result = await pressEscape(ms.input.element, { isComposing: true })

    expect(expanded()).toBe('true')
    expect(result.prevented).toBe(false)
  })

  it('keyboard 為 false 時不處理', async () => {
    ms = mountMultiselect(SLOT, { keyboard: false })
    await ms.focus()

    await pressEscape(ms.input.element)

    expect(expanded()).toBe('true')
  })
})

describe('Esc：編輯 tag 時取消編輯', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const expanded = () => ms.input.attributes('aria-expanded')
  const modelEmits = () => (ms.app.emitted('update:modelValue') ?? []).length

  it('custom 值的輸入框：改到一半按 Esc，值退回原樣、不 emit，焦點回主輸入框、選單關閉', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'age', operator: '=', value: '20' }] })
    await ms.focus()
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await sleep(50)
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
    input.element.focus()
    await input.setValue('99')
    const emitsBefore = modelEmits()

    const result = await pressEscape(input.element)
    await sleep(150)
    await flushPromises()

    expect(result).toEqual({ prevented: true, reachedDocument: false })
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.tags()).toEqual(['Age 20'])
    expect(modelEmits()).toBe(emitsBefore)
    expect(document.activeElement).toBe(ms.input.element)
    expect(expanded()).toBe('false')
  })

  it('custom 值的輸入框：值重複時按 Esc，也是退回原值、收起重複提示', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await sleep(50)
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
    input.element.focus()
    await input.setValue('20')

    await pressEscape(input.element)
    await sleep(150)
    await flushPromises()

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(input.element.value).toBe('30')
    expect(ms.tags()).toEqual(['Age 20', 'Age 30'])
    expect(ms.wrapper.find('.v-tag__value--warning').exists()).toBe(false)
    expect(ms.model).toEqual([
      { key: 'age', operator: '=', value: '20' },
      { key: 'age', operator: '=', value: '30' }
    ])
  })

  it('從選單改值的 tag：按 Esc 結束編輯，tag 不變', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await sleep(50)
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(true)
    expect(expanded()).toBe('true')

    const result = await pressEscape(document.activeElement!)
    await sleep(150)
    await flushPromises()

    expect(result.prevented).toBe(true)
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
    expect(document.activeElement).toBe(ms.input.element)
    expect(expanded()).toBe('false')
  })
})
