import { afterEach, describe, expect, it } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw"><b>Taiwan</b></v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="name" custom>
    <v-tag-option title>Name</v-tag-option>
    <v-tag-option value="eren">Eren</v-tag-option>
  </v-tag-dropdown>
`

describe('v-model 輸出', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('依選取順序輸出 tag 陣列', async () => {
    ms = mountMultiselect(SLOT, { merge: false })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Name')
    await ms.clickOption('Eren')

    expect(ms.model).toEqual([
      { key: 'country', operator: '=', value: 'tw' },
      { key: 'name', operator: '=', value: 'eren' },
    ])
  })

  it('使用者自行輸入的值帶 custom: true', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Name')
    await ms.type('Mikasa')
    await ms.press('Enter')

    expect(ms.model).toEqual([{ key: 'name', operator: '=', value: 'Mikasa', custom: true }])
  })

  it('groupByKey 開啟時輸出 { key: values[] }', async () => {
    ms = mountMultiselect(SLOT, { groupByKey: true })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.model).toEqual({ country: ['tw'] })
  })
})

describe('從外部設定 v-model', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('初始值對到 option 時，tag 顯示該 option 的 HTML', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').html()).toContain('<b>Taiwan</b>')
  })

  it('掛載後改 v-model，畫面跟著更新', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.setModel([{ key: 'country', operator: '=', value: 'jp' }])

    expect(ms.tags()).toEqual(['Country Japan'])
  })

  it('也接受 groupByKey 的 { key: values[] } 格式', async () => {
    ms = mountMultiselect(SLOT, {}, { model: { country: ['tw'] } })
    await ms.focus()

    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('對不到 option、dropdown 有開 custom：收下，tag 顯示純文字', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'name', operator: '=', value: 'Levi' }] })
    await ms.focus()

    expect(ms.tags()).toEqual(['Name Levi'])
  })

  it('對不到 option、dropdown 沒開 custom：丟棄，v-model 也不保留', async () => {
    ms = mountMultiselect(SLOT, {}, {
      model: [
        { key: 'country', operator: '=', value: 'kr' },
        { key: 'country', operator: '=', value: 'tw' },
      ],
    })
    await ms.focus()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })

  it('外部清空 v-model 會清掉所有 tag', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()
    await ms.setModel([])

    expect(ms.tags()).toEqual([])
  })

  it('掛載時 v-model 為空，不會清掉 option selected 產生的 tag', async () => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option value="tw" selected>Taiwan</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [] }
    )
    await ms.focus()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })
})
