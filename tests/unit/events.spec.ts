import { afterEach, describe, expect, it } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
  </v-tag-dropdown>
`

describe('input-value 事件', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('輸入框每次變動都送出目前的字串', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.type('Ta')
    await ms.type('Tai')

    expect(ms.app.emitted('input-value')).toEqual([['Ta'], ['Tai']])
  })
})

describe('visible-change 事件', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('下拉選單開啟時送出 true', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()

    expect(ms.app.emitted('visible-change')).toEqual([[true]])
  })

  it('所有選項都選完、下拉選單關閉時送出 false', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const emitted = ms.app.emitted('visible-change') ?? []
    expect(emitted[emitted.length - 1]).toEqual([false])
  })
})

describe('status 事件', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('所有選項都選完時送出 select-down', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const emitted = (ms.app.emitted('status') ?? []) as string[][][]
    expect(emitted[emitted.length - 1][0]).toContain('select-down')
  })
})
