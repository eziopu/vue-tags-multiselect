import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'

describe('conjunction 與 Backspace', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('props.conjunction 固定為 OR 時，Backspace 刪除最後一個 tag 而不是清掉 conjunction', async () => {
    ms = mountMultiselect(SLOT, { conjunction: 'OR' })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.press('Backspace')

    expect(ms.tags()).toEqual([])
  })

  it('使用者透過系統 option 選了 OR 後，Backspace 先清掉 OR、保留 tag', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickSystemOption('conjunction')
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(false)

    await ms.press('Backspace')

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(true)
  })
})

describe('disabled option', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('點擊 disabled option 不會產生 tag', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
        <v-tag-option value="jp" disabled>Japan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Japan')

    expect(ms.tags()).toEqual([])
    expect(ms.stash()).toBe('Country')
  })

  it('同時設定 disabled 與 selected 的 option 仍會在掛載時自動成為 tag', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="jp" disabled selected>Japan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()

    expect(ms.lastModel()).toEqual([{ key: 'country', operator: '=', value: 'jp' }])
  })
})

describe('搜尋輸入特殊字元', () => {
  const SLOT = `
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="a">Foo (bar)</v-tag-option>
      <v-tag-option value="b">abc</v-tag-option>
      <v-tag-option value="c">a.c</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('輸入 ( 不會出錯，並比對到含 ( 的 option', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.type('(')

    expect(ms.isHidden('Foo (bar)')).toBe(false)
    expect(ms.isHidden('abc')).toBe(true)
  })

  it('輸入 . 只比對字面上的點，不當成正則的任意字元', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.type('a.c')

    expect(ms.isHidden('a.c')).toBe(false)
    expect(ms.isHidden('abc')).toBe(true)
  })
})

describe('pushTag() 比對既有 option', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw"><b>Taiwan</b></v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('key 與 value 都對到既有 option 時，tag 使用該 option 的 HTML', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.pushTag({ key: 'country', value: 'tw' })

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').html()).toContain('<b>Taiwan</b>')
  })
})

describe('卸載後的計時器', () => {
  afterEach(() => vi.useRealTimers())

  it('輸入框失焦後馬上卸載元件，不會在計時器裡讀到已卸載的 DOM', async () => {
    const ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    // 只假造 setTimeout：flushPromises 依賴 setImmediate，不能一起假造
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    ms.input.element.blur()
    ms.unmount()

    // 失焦判斷的延遲是 200ms（APP_INPUT_BLUR）
    expect(() => vi.advanceTimersByTime(300)).not.toThrow()
  })
})
