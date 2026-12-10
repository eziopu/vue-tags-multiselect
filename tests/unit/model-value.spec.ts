import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import type { GroupedModelValue, TagToken } from '@/types'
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
      { key: 'name', operator: '=', value: 'eren' }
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

  it('groupByKey：沒有 key 的 tag 歸在 "null" 底下，值都是字串', async () => {
    ms = mountMultiselect(SLOT, { groupByKey: true })
    await ms.focus()
    await ms.type('free')
    await ms.press('Enter')
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const model = ms.model as GroupedModelValue
    expect(model).toEqual({ null: ['free'], country: ['tw'] })
    // 型別和實際輸出一致：值是 string[]，不含 null
    expectTypeOf(model.country).toEqualTypeOf<string[]>()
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

  it('對不到 option、dropdown 沒開 custom：先不顯示，父層的值不被改掉', async () => {
    const model = [
      { key: 'country', operator: '=', value: 'kr' },
      { key: 'country', operator: '=', value: 'tw' }
    ]
    ms = mountMultiselect(SLOT, {}, { model })
    await ms.focus()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual(model)
  })

  it('外部設值不會 emit 回父層', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()
    await ms.setModel([{ key: 'country', operator: '=', value: 'jp' }])

    expect(ms.tags()).toEqual(['Country Japan'])
    expect(ms.app.emitted('update:modelValue')).toBeUndefined()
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

describe('v-model 有值時 option 的 selected 不生效', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('初始 v-model 與 selected 不同：顯示 v-model 的值，父層不被改寫', async () => {
    const model = [{ key: 'country', operator: '=', value: 'jp' }]
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option value="tw" selected>Taiwan</v-tag-option>
         <v-tag-option value="jp">Japan</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model }
    )
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Japan'])
    expect(ms.model).toEqual(model)
    expect(ms.app.emitted('update:modelValue')).toBeUndefined()
  })

  it('選項之後才載入（含 selected）：補上 v-model 的值，selected 不加 tag', async () => {
    const state = reactive({ countries: [] as { value: string; selected: boolean }[] })
    const model = [{ key: 'country', operator: '=', value: 'jp' }]
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option v-for="c in state.countries" :key="c.value" :value="c.value" :selected="c.selected">{{ c.value }}</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model, state }
    )
    await flushPromises()

    state.countries.push({ value: 'tw', selected: true }, { value: 'jp', selected: false })
    await flushPromises()

    expect(ms.tags()).toEqual(['Country jp'])
    expect(ms.model).toEqual(model)
    expect(ms.app.emitted('update:modelValue')).toBeUndefined()
  })

  it('initialize() 清掉 tag 後重新掛載的 selected 仍會生效（demo 的用法）', async () => {
    const state = reactive({ selected: false })
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title :selected="state.selected">Country</v-tag-option>
         <v-tag-option value="tw">Taiwan</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [], state }
    )
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(ms.model).toHaveLength(1)

    state.selected = true
    await flushPromises()
    ;(ms.app.vm as unknown as { initialize: () => void }).initialize()
    await flushPromises()

    expect(ms.tags()).toEqual([])
    expect(ms.stash()).toBe('Country')
    expect(ms.model).toEqual([])
  })
})

describe('option 的 selected 只在掛載時套用', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const COUNTRY = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw" :selected="state.selected">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
  `

  it('掛載後才改成 true：不選取', async () => {
    const state = reactive({ selected: false })
    ms = mountMultiselect(COUNTRY, {}, { state })
    await flushPromises()

    state.selected = true
    await flushPromises()

    expect(ms.tags()).toEqual([])
  })

  it('clearTags() 之後不會再選取；initialize() 重新掛載 option，會再套用一次', async () => {
    const state = reactive({ selected: true })
    ms = mountMultiselect(COUNTRY, {}, { state })
    await flushPromises()
    expect(ms.tags()).toEqual(['Country Taiwan'])
    const vm = ms.app.vm as unknown as { clearTags: () => void; initialize: () => void }

    vm.clearTags()
    await flushPromises()
    expect(ms.tags()).toEqual([])

    vm.initialize()
    await flushPromises()
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })
})

describe('父層原地修改 v-model 陣列', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  // 先由使用者選一個 tag，父層手上的陣列就是元件 emit 出來的那一個
  const mountWithUserTag = async (props = {}) => {
    ms = mountMultiselect(SLOT, { merge: false, ...props })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
  }

  it('push 一筆：畫面加上新的 tag', async () => {
    await mountWithUserTag()
    ;(ms.model as TagToken[]).push({ key: 'name', operator: '=', value: 'eren' })
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan', 'Name Eren'])
  })

  it('splice 刪一筆：畫面跟著刪', async () => {
    await mountWithUserTag()
    ;(ms.model as TagToken[]).splice(0, 1)
    await flushPromises()

    expect(ms.tags()).toEqual([])
  })

  it('改欄位：畫面換成新的值', async () => {
    await mountWithUserTag()
    ;(ms.model as TagToken[])[0].value = 'jp'
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Japan'])
  })

  it('groupByKey：改陣列內的值也會更新', async () => {
    await mountWithUserTag({ groupByKey: true })
    ;(ms.model as GroupedModelValue).country.push('jp')
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan', 'Country Japan'])
  })
})

describe('從外部設定 v-model：選項之後才載入', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  // country 的 option 從 state 來，模擬 API 載入；name 是一開始就有的 dropdown
  const ASYNC_SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option v-for="c in state.countries" :key="c.value" :value="c.value">{{ c.label }}</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="eren">Eren</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown v-if="state.cityReady" value="city">
      <v-tag-option title>City</v-tag-option>
      <v-tag-option value="tpe">Taipei</v-tag-option>
    </v-tag-dropdown>
  `
  const loadCountries = (state: { countries: { value: string; label: string }[] }) =>
    state.countries.push({ value: 'tw', label: 'Taiwan' }, { value: 'jp', label: 'Japan' })

  it('option 載入後補上 tag，父層的值全程不變', async () => {
    const state = reactive({
      countries: [] as { value: string; label: string }[],
      cityReady: false
    })
    const model = [{ key: 'country', operator: '=', value: 'tw' }]
    ms = mountMultiselect(ASYNC_SLOT, {}, { model, state })
    await ms.focus()

    expect(ms.tags()).toEqual([])
    expect(ms.model).toEqual(model)

    loadCountries(state)
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual(model)
    expect(ms.app.emitted('update:modelValue')).toBeUndefined()
  })

  it('dropdown 之後才掛載也會補上，且保留原本的順序', async () => {
    const state = reactive({
      countries: [] as { value: string; label: string }[],
      cityReady: false
    })
    const model = [
      { key: 'city', operator: '=', value: 'tpe' },
      { key: 'name', operator: '=', value: 'eren' }
    ]
    ms = mountMultiselect(ASYNC_SLOT, { merge: false }, { model, state })
    await ms.focus()

    expect(ms.tags()).toEqual(['Name Eren'])
    expect(ms.model).toEqual(model)

    state.cityReady = true
    await flushPromises()

    expect(ms.tags()).toEqual(['City Taipei', 'Name Eren'])
    expect(ms.model).toEqual(model)
  })

  it('使用者改過 tag 之後以畫面為準，之後載入的選項不再補上', async () => {
    const state = reactive({
      countries: [] as { value: string; label: string }[],
      cityReady: false
    })
    ms = mountMultiselect(
      ASYNC_SLOT,
      {},
      { model: [{ key: 'country', operator: '=', value: 'tw' }], state }
    )
    await ms.focus()
    await ms.clickOption('Name')
    await ms.clickOption('Eren')

    expect(ms.model).toEqual([{ key: 'name', operator: '=', value: 'eren' }])

    loadCountries(state)
    await flushPromises()

    expect(ms.tags()).toEqual(['Name Eren'])
    expect(ms.model).toEqual([{ key: 'name', operator: '=', value: 'eren' }])
  })
})

describe('key／value 與 Object 原型屬性同名', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('外部 v-model 的 key 是 constructor（沒有這個 dropdown）：先不顯示，不丟例外', async () => {
    const errors: unknown[] = []
    const model = [
      { key: 'constructor', operator: '=', value: 'x' },
      { key: 'country', operator: '=', value: 'tw' }
    ]
    ms = mountMultiselect(SLOT, {}, { model, errors })
    await flushPromises()

    expect(errors).toEqual([])
    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.model).toEqual(model)
  })

  it('外部 v-model 的 value 是 toString（沒有這個 option、沒開 custom）：先不顯示', async () => {
    const errors: unknown[] = []
    ms = mountMultiselect(
      SLOT,
      {},
      { model: [{ key: 'country', operator: '=', value: 'toString' }], errors }
    )
    await flushPromises()

    expect(errors).toEqual([])
    expect(ms.tags()).toEqual([])
  })

  it('dropdown 的 value 是 constructor、option 的 value 是 toString：可選取，groupByKey 照常輸出', async () => {
    const errors: unknown[] = []
    ms = mountMultiselect(
      `<v-tag-dropdown value="constructor">
         <v-tag-option title>C</v-tag-option>
         <v-tag-option value="toString">T</v-tag-option>
       </v-tag-dropdown>`,
      { groupByKey: true },
      { errors }
    )
    await ms.focus()
    expect(ms.isHidden('T')).toBe(true)
    await ms.clickOption('C')
    expect(ms.isHidden('T')).toBe(false)
    await ms.clickOption('T')

    expect(errors).toEqual([])
    expect(ms.tags()).toEqual(['C T'])
    expect(ms.model).toEqual({ constructor: ['toString'] })
  })
})

describe('兩個同 value 的 dropdown', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    ms?.unmount()
    vi.restoreAllMocks()
  })

  const TWO = `
    <v-tag-dropdown v-if="state.first" value="c" custom>
      <v-tag-option title>C1</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown v-if="state.second" value="c" custom>
      <v-tag-option title>C2</v-tag-option>
    </v-tag-dropdown>
  `

  it('後註冊的卸載：先註冊的狀態還在，v-model 照常對得到', async () => {
    const state = reactive({ first: true, second: true })
    ms = mountMultiselect(TWO, {}, { state })
    await ms.focus()
    state.second = false
    await flushPromises()

    await ms.setModel([{ key: 'c', operator: '=', value: 'x' }])
    expect(ms.tags()).toEqual(['C1 x'])
  })

  it('先註冊的卸載：由還在的那個接手', async () => {
    const state = reactive({ first: true, second: true })
    ms = mountMultiselect(TWO, {}, { state })
    await ms.focus()
    state.first = false
    await flushPromises()

    await ms.setModel([{ key: 'c', operator: '=', value: 'x' }])
    expect(ms.tags()).toEqual(['C2 x'])
  })

  it('debugLog 開啟時印出警告', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    ms = mountMultiselect(TWO, { debugLog: true }, { state: { first: true, second: true } })
    await flushPromises()

    expect(
      spy.mock.calls.some((call) => String(call[0]).includes('Duplicate dropdown value'))
    ).toBe(true)
  })
})

describe('v-model 與 option 的查找', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('重複的 tag（同 key、值、運算子）只留第一個，其餘照順序', async () => {
    const model = [
      { key: 'country', operator: '=', value: 'tw' },
      { key: 'country', operator: '=', value: 'jp' },
      { key: 'country', operator: '=', value: 'tw' }
    ]
    ms = mountMultiselect(SLOT, { merge: false }, { model })
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan', 'Country Japan'])
  })

  it('option 沒重新掛載、只改了 value：v-model 與 pushTag() 都對得到新的值', async () => {
    const state = reactive({ value: 'tw' })
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option :value="state.value"><b>Taiwan</b></v-tag-option>
       </v-tag-dropdown>`,
      { merge: false },
      { state }
    )
    await flushPromises()
    // 先查一次，讓索引建起來
    await ms.setModel([{ key: 'country', operator: '=', value: 'tw' }])
    expect(ms.wrapper.find('.v-tag b').exists()).toBe(true)

    state.value = 'roc'
    await flushPromises()
    await ms.setModel([{ key: 'country', operator: '=', value: 'roc' }])
    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.wrapper.find('.v-tag b').exists()).toBe(true)
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'roc' }])

    await ms.setModel([])
    expect(await ms.pushTag({ key: 'country', value: 'roc' })).toBe(true)
    expect(ms.model).toEqual([{ key: 'country', operator: '=', value: 'roc' }])
  })
})
