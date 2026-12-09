import { afterEach, describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from './helpers'
import type { AppProps } from '@/types'

// 使用端用程式（v-model、pushTag()、props、expose）做的改動不阻擋；disabled、loading、creatable 只管使用者在畫面上的操作。
// pushTag() 預設和使用者點選一樣受限制，`force: true` 才略過

const DROPDOWNS = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="color" custom>
    <v-tag-option title>Color</v-tag-option>
  </v-tag-dropdown>
`

describe('pushTag() 的強制模式（force）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it.each(['disabled', 'loading', 'dropdownLoading'] as const)(
    '%s 時：預設不新增，force 照樣新增',
    async (lock) => {
      ms = mountMultiselect(DROPDOWNS, { [lock]: true })
      await flushPromises()

      await ms.pushTag({ key: 'country', value: 'tw' })
      expect(ms.tags()).toEqual([])

      await ms.pushTag({ key: 'country', value: 'tw', force: true })
      await ms.pushTag({ key: 'color', value: 'red', force: true })
      await ms.pushTag({ value: 'free', force: true })
      expect(ms.tags()).toEqual(['Country Taiwan', 'Color red', 'free'])
      expect(ms.model).toEqual([
        { key: 'country', operator: '=', value: 'tw' },
        { key: 'color', operator: '=', value: 'red', custom: true },
        { key: null, operator: '=', value: 'free', custom: true }
      ])
    }
  )

  it('停用時 force 新增不會把焦點移進元件', async () => {
    const props = reactive<Partial<AppProps>>({ disabled: false })
    ms = mountMultiselect(DROPDOWNS, props)
    // 使用者操作過元件後離開（之後程式才會把焦點移回主輸入框）
    await ms.focus()
    ms.input.element.blur()
    await new Promise((resolve) => setTimeout(resolve, 250))
    await flushPromises()

    props.disabled = true
    await flushPromises()
    await ms.pushTag({ key: 'country', value: 'tw', force: true })
    await ms.pushTag({ key: 'color', value: 'red', force: true })

    expect(ms.tags()).toEqual(['Country Taiwan', 'Color red'])
    expect(ms.wrapper.element.contains(document.activeElement)).toBe(false)
  })

  it('creatable 為 false：沒有 key 或對不到 dropdown 的 tag 預設不新增，force 照樣新增', async () => {
    ms = mountMultiselect(DROPDOWNS, { creatable: false })

    await ms.pushTag({ value: 'free' })
    await ms.pushTag({ key: 'size', value: 'L' })
    expect(ms.tags()).toEqual([])

    await ms.pushTag({ value: 'free', force: true })
    await ms.pushTag({ key: 'size', value: 'L', force: true })
    expect(ms.model).toEqual([
      { key: null, operator: '=', value: 'free', custom: true },
      { key: 'size', operator: '=', value: 'L', custom: true }
    ])
  })

  it('force 也不新增重複的 tag', async () => {
    ms = mountMultiselect(DROPDOWNS, { disabled: true })
    await flushPromises()

    await ms.pushTag({ key: 'country', value: 'tw', force: true })
    await ms.pushTag({ key: 'country', value: 'tw', force: true })
    await ms.pushTag({ value: 'free', force: true })
    await ms.pushTag({ value: 'free', force: true })

    expect(ms.tags()).toEqual(['Country Taiwan', 'free'])
  })
})

describe('外部設 v-model：沒有 key 的 tag', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('creatable 為 false 也照收（creatable 只管從輸入框建立）', async () => {
    ms = mountMultiselect(
      DROPDOWNS,
      { creatable: false },
      { model: [{ key: null, operator: '=', value: 'free' }] }
    )
    await flushPromises()

    expect(ms.tags()).toEqual(['free'])
  })

  it('帶運算子：照收，運算子以純文字顯示在值前面', async () => {
    const operator = '<i id="injected">!=</i>'
    ms = mountMultiselect(
      DROPDOWNS,
      {},
      {
        model: [
          { key: null, operator: '!=', value: 'free' },
          { key: null, operator, value: 'x' }
        ]
      }
    )
    await flushPromises()

    expect(ms.tags()).toEqual(['!= free', `${operator} x`])
    expect(ms.wrapper.find('#injected').exists()).toBe(false)
  })

  it('同值不同運算子是兩個 tag；使用者改動後輸出保留運算子', async () => {
    ms = mountMultiselect(
      DROPDOWNS,
      {},
      {
        model: [
          { key: null, operator: '=', value: 'free' },
          { key: null, operator: '!=', value: 'free' }
        ]
      }
    )
    await ms.focus()
    await ms.type('more')
    await ms.press('Enter')

    expect(ms.model).toEqual([
      { key: null, operator: '=', value: 'free', custom: true },
      { key: null, operator: '!=', value: 'free', custom: true },
      { key: null, operator: '=', value: 'more', custom: true }
    ])
  })
})

describe('pushTag() 回傳 tag 有沒有新增或改變', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const NO_TITLE = `
    <v-tag-dropdown value="size">
      <v-tag-option value="s">S</v-tag-option>
    </v-tag-dropdown>
  `

  it('新增成功是 true；重複、沒有值、dropdown 沒有標題 option 是 false', async () => {
    ms = mountMultiselect(DROPDOWNS + NO_TITLE)
    await flushPromises()

    expect(await ms.pushTag({ key: 'country', value: 'tw' })).toBe(true)
    expect(await ms.pushTag({ key: 'color', value: 'red' })).toBe(true)
    expect(await ms.pushTag({ value: 'free' })).toBe(true)

    expect(await ms.pushTag({ key: 'country', value: 'tw' })).toBe(false)
    expect(await ms.pushTag({ value: 'free' })).toBe(false)
    expect(await ms.pushTag({ key: 'color', value: '' })).toBe(false)
    expect(await ms.pushTag({ key: 'size', value: 'm' })).toBe(false)
    expect(ms.tags()).toEqual(['Country Taiwan', 'Color red', 'free'])
  })

  it('停用、creatable 為 false：沒給 force 是 false，給了 force 是 true；force 也不新增重複的', async () => {
    const props = reactive<Partial<AppProps>>({ disabled: true, creatable: false })
    ms = mountMultiselect(DROPDOWNS, props)
    await flushPromises()

    expect(await ms.pushTag({ key: 'country', value: 'tw' })).toBe(false)
    expect(await ms.pushTag({ key: 'country', value: 'tw', force: true })).toBe(true)
    expect(await ms.pushTag({ key: 'country', value: 'tw', force: true })).toBe(false)

    props.disabled = false
    await flushPromises()
    expect(await ms.pushTag({ value: 'free' })).toBe(false)
    expect(await ms.pushTag({ value: 'free', force: true })).toBe(true)
  })

  it('完成選取中的 tag、改寫編輯中的 tag 是 true；改成和別的 tag 重複是 false', async () => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.clickOption('Country')
    expect(await ms.pushTag({ value: 'tw' })).toBe(true)
    expect(ms.tags()).toEqual(['Country Taiwan'])

    await ms.clickOption('Country')
    await ms.clickOption('Japan')
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await flushPromises()
    expect(await ms.pushTag({ value: 'tw' })).toBe(false)

    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await flushPromises()
    expect(await ms.pushTag({ value: 'green-tea' })).toBe(true)
    expect(ms.model).toEqual([
      { key: 'country', operator: '=', value: 'tw' },
      { key: 'country', operator: '=', value: 'green-tea', custom: true }
    ])
  })
})
