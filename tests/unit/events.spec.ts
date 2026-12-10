import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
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

  it('所有選項都選完時送出 select-done', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const emitted = (ms.app.emitted('status') ?? []) as string[][][]
    expect(emitted[emitted.length - 1][0]).toContain('select-done')
  })
})

describe('remove-tag 事件', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const AGE = `
    <v-tag-dropdown value="age" :operators="['=', '!=']" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18">18</v-tag-option>
    </v-tag-dropdown>
  `
  const removeTagAt = async (index: number) => {
    await ms.wrapper
      .findAll('.v-tags-multiselect__tags .v-tag')
      [index].find('.v-partial__close-icon')
      .trigger('click')
    await flushPromises()
  }

  it('送出被刪掉的 tag（與 v-model 的元素同格式），分得出運算子', async () => {
    ms = mountMultiselect(
      AGE,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '18' },
          { key: 'age', operator: '!=', value: '18' },
          { key: 'age', operator: '!=', value: '30' }
        ]
      }
    )
    await ms.focus()

    await removeTagAt(1)
    await removeTagAt(1)

    expect(ms.app.emitted('remove-tag')).toEqual([
      [{ key: 'age', operator: '!=', value: '18' }],
      [{ key: 'age', operator: '!=', value: '30', custom: true }]
    ])
  })

  it('只有使用者刪除 tag 才送：清除鈕、clearTags()、initialize()、外部設 v-model 都不送', async () => {
    type Exposed = { clearTags: () => void; initialize: () => void }
    const tw = { key: 'country', operator: '=', value: 'tw' }
    ms = mountMultiselect(SLOT, { clearable: true }, { model: [tw] })
    await ms.focus()
    const vm = ms.app.vm as unknown as Exposed

    await ms.wrapper.find('.v-tags-clear').trigger('click')
    await flushPromises()
    expect(ms.app.emitted('clear')).toHaveLength(1)

    await ms.setModel([tw])
    vm.clearTags()
    await flushPromises()

    await ms.setModel([tw])
    vm.initialize()
    await flushPromises()

    await ms.setModel([tw])
    await ms.setModel([])

    expect(ms.app.emitted('remove-tag')).toBeUndefined()
  })
})

describe('selecting-tag 事件', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const last = () => {
    const emitted = ms.app.emitted('selecting-tag') ?? []
    return emitted[emitted.length - 1]?.[0]
  }

  it('只送純值：選了標題送 { key, operator, value: null }，完成後送 {}', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    expect(last()).toEqual({ key: 'country', operator: '=', value: null })

    await ms.clickOption('Taiwan')
    expect(last()).toEqual({})
  })

  it('有多個運算子時，還沒選運算子送 operator: null', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="age" :operators="['>', '<']" custom>
        <v-tag-option title>Age</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Age')

    expect(last()).toEqual({ key: 'age', operator: null, value: null })
  })
})
