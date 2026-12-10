import { afterEach, describe, expect, it } from 'vitest'
import { mountMultiselect, type MultiselectDriver } from './helpers'

// 字串是簡寫；物件的 label 可放 HTML。避免在 template 字串裡出現 < >，用 != 與 gt 示範
const AGE = (attrs = '') => `
  <v-tag-dropdown value="age" :operators="['=', '!=', { value: 'gt', label: '大於' }]" ${attrs}>
    <v-tag-option title>Age</v-tag-option>
    <v-tag-option value="18">18</v-tag-option>
    <v-tag-option value="30">30</v-tag-option>
  </v-tag-dropdown>
`
const COUNTRY = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
  </v-tag-dropdown>
`

describe('沒有設定 operators', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('選標題後直接列出值，沒有選運算子的步驟', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')

    expect(ms.operatorOptions()).toEqual([])
    expect(ms.isHidden('Taiwan')).toBe(false)
  })

  it('產生的 tag 運算子為預設的 =', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })
})

describe('設定多個 operators', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('選標題後先列出運算子，值暫時隱藏', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')

    expect(ms.operatorOptions()).toEqual(['=', '!=', '大於'])
    expect(ms.isHidden('18')).toBe(true)
  })

  it('選了運算子才列出值，產生的 tag 帶該運算子', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    expect(ms.operatorOptions()).toEqual([])
    expect(ms.isHidden('18')).toBe(false)

    await ms.clickOption('18')

    expect(ms.tags()).toEqual(['Age 大於 18'])
    expect(ms.model).toEqual([{ key: 'age', operator: 'gt', value: '18' }])
  })

  it('選預設的 = 時，tag 上不顯示運算子', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('=')
    await ms.clickOption('18')

    expect(ms.tags()).toEqual(['Age 18'])
    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '18' }])
  })

  it('可用方向鍵移到運算子再按 Enter 選取', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    // 系統選單順序：Undo、=、!=、大於
    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    await ms.press('Enter')
    await ms.clickOption('30')

    expect(ms.model).toEqual([{ key: 'age', operator: '!=', value: '30' }])
  })

  it('選運算子階段按 Backspace 會取消暫存 tag', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    await ms.press('Backspace')

    expect(ms.stash()).toBeNull()
    expect(ms.operatorOptions()).toEqual([])
  })

  it('選好運算子後按 Backspace 先退回選運算子，再按一次才取消暫存 tag', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('!=')

    await ms.press('Backspace')
    expect(ms.stash()).toBe('Age')
    expect(ms.operatorOptions()).toEqual(['=', '!=', '大於'])

    await ms.press('Backspace')
    expect(ms.stash()).toBeNull()
  })

  it('選好運算子後點 Undo 也只退回選運算子', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('!=')
    await ms.clickSystemOption('undo')

    expect(ms.stash()).toBe('Age')
    expect(ms.operatorOptions()).toEqual(['=', '!=', '大於'])
  })

  it('只有一個運算子（自動帶入）時，Backspace 直接取消暫存 tag', async () => {
    ms = mountMultiselect(
      AGE().replace(
        `:operators="['=', '!=', { value: 'gt', label: '大於' }]"`,
        `:operators="['!=']"`
      )
    )
    await ms.focus()
    await ms.clickOption('Age')
    expect(ms.stash()).toContain('!=')

    await ms.press('Backspace')
    expect(ms.stash()).toBeNull()
  })

  it('同一個值搭配不同運算子各成一個 tag', async () => {
    ms = mountMultiselect(AGE(), { conjunction: 'OR' })
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    await ms.clickOption('18')
    await ms.clickOption('Age')
    await ms.clickOperator('!=')
    await ms.clickOption('18')

    expect(ms.tags()).toEqual(['Age 大於 18', 'Age != 18'])
  })

  it('merge 時只合併同 key、同運算子的值', async () => {
    ms = mountMultiselect(AGE(), { conjunction: 'OR' })
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    await ms.clickOption('18')
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    await ms.clickOption('30')

    expect(ms.tags()).toEqual(['Age 大於 18 30'])
  })

  it('custom dropdown 在選完運算子後輸入的值帶該運算子', async () => {
    ms = mountMultiselect(AGE('custom'))
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    await ms.type('20')
    await ms.press('Enter')

    expect(ms.model).toEqual([{ key: 'age', operator: 'gt', value: '20', custom: true }])
  })

  it('只有一個運算子時直接帶入，不出現選運算子的步驟', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="age" :operators="[{ value: 'gt', label: '大於' }]">
        <v-tag-option title>Age</v-tag-option>
        <v-tag-option value="18">18</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Age')
    expect(ms.operatorOptions()).toEqual([])

    await ms.clickOption('18')

    expect(ms.model).toEqual([{ key: 'age', operator: 'gt', value: '18' }])
  })
})

describe('運算子與 v-model／pushTag／data mode', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('外部設定 v-model 時帶入運算子', async () => {
    ms = mountMultiselect(AGE(), {}, { model: [{ key: 'age', operator: 'gt', value: '18' }] })
    await ms.focus()

    expect(ms.tags()).toEqual(['Age 大於 18'])
  })

  it('外部設定的運算子不在清單裡就不顯示，父層的值不被改掉', async () => {
    const model = [
      { key: 'age', operator: 'lt', value: '18' },
      { key: 'age', operator: 'gt', value: '30' }
    ]
    ms = mountMultiselect(AGE(), {}, { model })
    await ms.focus()

    expect(ms.tags()).toEqual(['Age 大於 30'])
    expect(ms.model).toEqual(model)
  })

  it('pushTag() 可以指定運算子', async () => {
    ms = mountMultiselect(AGE())
    await ms.focus()
    await ms.pushTag({ key: 'age', value: '18', operator: 'gt' })

    expect(ms.model).toEqual([{ key: 'age', operator: 'gt', value: '18' }])
  })

  // 比照文件：option 裡的元件在使用者選好標題與運算子後呼叫 pushTag({ value })
  const selectAgeWith = async (operator: string) => {
    await ms.clickOption('Age')
    await ms.clickOperator(operator)
  }

  it('pushTag() 用暫存 tag 已選的運算子判斷重複：已有同運算子的 tag 就不再建立', async () => {
    ms = mountMultiselect(AGE(), { conjunction: 'OR' })
    await ms.focus()
    await selectAgeWith('大於')
    await ms.clickOption('18')

    await selectAgeWith('大於')
    await ms.pushTag({ value: '18' })

    expect(ms.model).toEqual([{ key: 'age', operator: 'gt', value: '18' }])
  })

  it('pushTag() 用暫存 tag 已選的運算子判斷重複：只有別的運算子的 tag 時照常建立', async () => {
    ms = mountMultiselect(AGE(), { conjunction: 'OR' })
    await ms.focus()
    await selectAgeWith('=')
    await ms.clickOption('18')

    await selectAgeWith('大於')
    await ms.pushTag({ value: '18' })
    await selectAgeWith('大於')
    await ms.pushTag({ value: '25' })

    expect(ms.model).toEqual([
      { key: 'age', operator: '=', value: '18' },
      { key: 'age', operator: 'gt', value: '18' },
      { key: 'age', operator: 'gt', value: '25', custom: true }
    ])
  })

  it('groupByKey 的格式會遺失運算子', async () => {
    ms = mountMultiselect(AGE(), { groupByKey: true })
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('大於')
    await ms.clickOption('18')

    expect(ms.model).toEqual({ age: ['18'] })
  })

  it('data mode 的 dropdown 物件可設定 operators', async () => {
    ms = mountMultiselect('', {
      options: [
        { value: 'age', operators: ['=', '!='], values: [{ title: true, value: 'Age' }, '18'] }
      ]
    })
    await ms.focus()
    await ms.clickOption('Age')

    expect(ms.operatorOptions()).toEqual(['=', '!='])
  })
})
