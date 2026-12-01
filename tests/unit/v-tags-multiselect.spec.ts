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
