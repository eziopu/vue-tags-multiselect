import { afterEach, describe, expect, it } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'
import type { OptionsInput } from '@/types'

const DROPDOWNS = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw"><b class="flag">Taiwan</b></v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="color" custom>
    <v-tag-option title>Color</v-tag-option>
  </v-tag-dropdown>
`

const HTML_VALUE = '<img src="x" id="injected">'

describe('tag 的 value 以純文字顯示（XSS）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('外部 v-model 帶入的 custom 值不會被當成 HTML', async () => {
    ms = mountMultiselect(
      DROPDOWNS,
      {},
      { model: [{ key: 'color', operator: '=', value: HTML_VALUE }] }
    )
    await ms.focus()

    expect(ms.wrapper.find('#injected').exists()).toBe(false)
    expect(ms.tags()).toEqual([`Color ${HTML_VALUE}`])
  })

  it('輸入框直接建立的 tag 不會被當成 HTML', async () => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.type(HTML_VALUE)
    await ms.press('Enter')

    expect(ms.wrapper.find('#injected').exists()).toBe(false)
    expect(ms.tags()).toEqual([HTML_VALUE])
  })

  it('pushTag() 指定、對不到 dropdown 的運算子以純文字顯示', async () => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.pushTag({ value: 'x', operator: '<i id="injected">!=</i>' })

    expect(ms.wrapper.find('#injected').exists()).toBe(false)
    expect(ms.wrapper.find('.v-tag__operator').text()).toBe('<i id="injected">!=</i>')
  })

  it('option 的內容（開發者寫的 HTML）照舊渲染', async () => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.wrapper.find('.v-tags-multiselect__tags .flag').exists()).toBe(true)
  })

  it('pushTag() 的 html 照舊渲染成 HTML（demo 色票的流程：先選標題再 pushTag）', async () => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.clickOption('Color')
    await ms.pushTag({ key: 'color', value: 'red', html: '<span class="swatch"></span>' })

    expect(ms.wrapper.find('.v-tags-multiselect__tags .swatch').exists()).toBe(true)
  })

  it.each([
    ['字串', 'v-a v-b'],
    ['陣列', ['v-a', 'v-b']]
  ] as const)('pushTag() 的 class 可以是%s，會加到 tag 上', async (_, cls) => {
    ms = mountMultiselect(DROPDOWNS)
    await ms.focus()
    await ms.pushTag({ value: 'hello', class: cls as string | string[] })

    const tag = ms.wrapper.find('.v-tags-multiselect__tags .v-tag')
    expect(tag.classes()).toEqual(expect.arrayContaining(['v-a', 'v-b']))
  })
})

describe('tag-value slot', () => {
  const SLOT = `
    ${DROPDOWNS}
    <template #tag-value="{ tag }">
      <span v-if="tag.key === 'color'" class="swatch" :data-tag="JSON.stringify(tag)"></span>
    </template>
  `
  const MODEL = [
    { key: 'country', operator: '=', value: 'tw' },
    { key: 'color', operator: '=', value: 'red' }
  ]
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it.each([true, false])('slot 渲染指定 key 的值，其餘照預設顯示（merge: %s）', async (merge) => {
    ms = mountMultiselect(SLOT, { merge }, { model: MODEL })
    await ms.focus()

    const swatch = ms.wrapper.find('.v-tags-multiselect__tags .swatch')
    expect(JSON.parse(swatch.attributes('data-tag')!)).toEqual({
      key: 'color',
      operator: '=',
      value: 'red',
      custom: true
    })
    // slot 對 country 沒渲染任何東西 → 回到預設的 option HTML
    expect(ms.wrapper.find('.v-tags-multiselect__tags .flag').exists()).toBe(true)
  })

  it('合併後的每個值都會經過 slot', async () => {
    ms = mountMultiselect(
      SLOT,
      {},
      {
        model: [
          { key: 'color', operator: '=', value: 'red' },
          { key: 'color', operator: '=', value: 'blue' }
        ]
      }
    )
    await ms.focus()

    const values = ms.wrapper
      .findAll('.v-tags-multiselect__tags .swatch')
      .map((el) => JSON.parse(el.attributes('data-tag')!).value)
    expect(values).toEqual(['red', 'blue'])
  })
})

describe('data mode：只有 html 以 HTML 渲染', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('字串簡寫與沒有 html 的 value 以純文字顯示，選取後的 tag 也是', async () => {
    ms = mountMultiselect('', {
      options: {
        name: [{ title: true, html: 'Name' }, HTML_VALUE, { value: '<i id="injected-value">x</i>' }]
      }
    })
    await ms.focus()

    expect(ms.wrapper.find('#injected').exists()).toBe(false)
    expect(ms.wrapper.find('#injected-value').exists()).toBe(false)
    expect(ms.option(HTML_VALUE).exists()).toBe(true)

    await ms.clickOption('Name')
    await ms.clickOption(HTML_VALUE)

    expect(ms.wrapper.find('#injected').exists()).toBe(false)
    expect(ms.tags()).toEqual([`Name ${HTML_VALUE}`])
    expect(ms.model).toEqual([{ key: 'name', operator: '=', value: HTML_VALUE }])
  })

  it('html 照常以 HTML 渲染，選取後複製到 tag', async () => {
    ms = mountMultiselect('', {
      options: {
        country: [
          { title: true, html: '<i class="icon"></i> Country' },
          { value: 'tw', html: '<b class="flag">Taiwan</b>' }
        ]
      }
    })
    await ms.focus()
    expect(ms.wrapper.find('.v-option.title i.icon').exists()).toBe(true)

    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag__title i.icon').exists()).toBe(true)
    expect(ms.wrapper.find('.v-tags-multiselect__tags b.flag').exists()).toBe(true)
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })

  it('搜尋比對畫面上的文字', async () => {
    ms = mountMultiselect('', { options: { name: ['<b>Korea</b>', 'Tom & Jerry', 'Japan'] } })
    await ms.focus()

    await ms.type('Korea')
    expect(ms.isHidden('<b>Korea</b>')).toBe(false)
    expect(ms.isHidden('Japan')).toBe(true)

    await ms.type('&')
    expect(ms.isHidden('Tom & Jerry')).toBe(false)
    expect(ms.isHidden('<b>Korea</b>')).toBe(true)
  })
})

describe('data mode 的 class：字串或陣列都可以', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const OPTIONS: OptionsInput = [
    {
      value: 'color',
      class: ['v-red', 'v-bold'],
      values: [
        { title: true, html: 'Color' },
        { value: 'red', class: ['v-mark'] }
      ]
    },
    {
      value: 'size',
      class: 'v-blue',
      values: [
        { title: true, html: 'Size' },
        { value: 'L', class: 'v-mark' }
      ]
    }
  ]

  it('dropdown 的 class 帶到 tag 上；option 的 class 只在 option 元素上', async () => {
    ms = mountMultiselect('', { options: OPTIONS, conjunction: 'OR' })
    await ms.focus()
    expect(ms.option('red').classes()).toContain('v-mark')
    expect(ms.option('L').classes()).toContain('v-mark')

    await ms.clickOption('Color')
    await ms.clickOption('red')
    await ms.clickOption('Size')
    await ms.clickOption('L')

    const tags = ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag')
    expect(tags[0].classes()).toEqual(expect.arrayContaining(['v-red', 'v-bold']))
    expect(tags[1].classes()).toContain('v-blue')
    expect(tags.some((tag) => tag.classes().includes('v-mark'))).toBe(false)
  })
})
