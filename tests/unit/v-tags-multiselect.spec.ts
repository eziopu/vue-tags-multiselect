import { afterEach, describe, expect, it } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'

const COUNTRY = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw"><b>Taiwan</b></v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
`

describe('v-tags-multiselect 基本行為', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('點 dropdown 標題後，標題成為暫存 tag', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')

    expect(ms.stash()).toBe('Country')
    expect(ms.tags()).toEqual([])
  })

  it('選完標題再選值，產生 tag 並以 tag 陣列 emit update:modelValue', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.stash()).toBeNull()
    expect(ms.lastModel()).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })

  it('tag 顯示的是 option 的 HTML 內容', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').html()).toContain('<b>Taiwan</b>')
  })

  it('輸入框為空時按 Backspace 會刪除最後一個 tag', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.press('Backspace')

    expect(ms.tags()).toEqual([])
    expect(ms.lastModel()).toEqual([])
  })

  it('暫存 tag 存在時按 Backspace 只清掉暫存、不刪已完成的 tag', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Country')
    await ms.press('Backspace')

    expect(ms.stash()).toBeNull()
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('options prop（data mode）會渲染成 dropdown／option', async () => {
    ms = mountMultiselect('', { options: { country: [{ title: true, value: 'Country' }, 'Taiwan'] } })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.lastModel()).toEqual([{ key: 'country', operator: '=', value: 'Taiwan' }])
  })
})

describe('選完標題後搜尋值', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const AGE = `
    <v-tag-dropdown value="age" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18">18</v-tag-option>
      <v-tag-option value="30">30</v-tag-option>
    </v-tag-dropdown>
  `

  it('不是 custom 的 dropdown：可以輸入，只顯示符合的值', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    expect(ms.input.element.maxLength).toBe(99)

    await ms.type('jap')
    expect(ms.isHidden('Japan')).toBe(false)
    expect(ms.isHidden('Taiwan')).toBe(true)

    await ms.clickOption('Japan')
    expect(ms.tags()).toEqual(['Country Japan'])
  })

  it('custom dropdown：輸入的字也會篩選值，按 Enter 照常建立自己的值', async () => {
    ms = mountMultiselect(AGE)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.type('3')
    expect(ms.isHidden('30')).toBe(false)
    expect(ms.isHidden('18')).toBe(true)

    await ms.type('35')
    await ms.press('Enter')
    expect(ms.tags()).toEqual(['Age 35'])
  })

  it('search 關閉時，不是 custom 的 dropdown 選完標題後不能輸入', async () => {
    ms = mountMultiselect(COUNTRY, { search: false })
    await ms.focus()
    await ms.clickOption('Country')

    expect(ms.input.element.maxLength).toBe(0)
  })

  it('打字找到標題再用滑鼠點：輸入框清空，值全部列出', async () => {
    ms = mountMultiselect(COUNTRY + AGE)
    await ms.focus()
    await ms.type('coun')
    await ms.clickOption('Country')

    expect(ms.input.element.value).toBe('')
    expect(ms.isHidden('Taiwan')).toBe(false)
    expect(ms.isHidden('Japan')).toBe(false)
  })
})
