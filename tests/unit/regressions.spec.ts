import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { vTagsMultiselect, vTagDropdown, vTagOption } from '@/index'
import type { AppProps, OptionsInput, StatusValue } from '@/types'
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

  it('選了 OR 再選標題：Backspace 先取消標題，再按一次才清掉 OR', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickSystemOption('conjunction')
    await ms.clickOption('Country')

    await ms.press('Backspace')
    expect(ms.stash()).toBeNull()
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(false)

    await ms.press('Backspace')
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(true)
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('merge 時 Backspace 一次只刪最後一個值', async () => {
    ms = mountMultiselect(SLOT, { conjunction: 'OR' })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Country')
    await ms.clickOption('Japan')
    expect(ms.tags()).toEqual(['Country Taiwan Japan'])

    await ms.press('Backspace')
    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.app.emitted('remove-tag')).toEqual([[{ key: 'country', operator: '=', value: 'jp' }]])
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

  it('掛載後同一個 tick 就卸載：nextTick 之後的選單定位不會讀到已卸載的 DOM', async () => {
    const errors: unknown[] = []
    const ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option value="tw">Taiwan</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [{ key: 'country', operator: '=', value: 'tw' }], errors }
    )
    ms.unmount()
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(errors).toEqual([])
  })
})

describe('就地編輯 tag 的值', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="age" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18">18</v-tag-option>
      <v-tag-option value="30">30</v-tag-option>
      <v-tag-option value="60">60</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  /** 點 tag 的值進入編輯；已在編輯中時輸入框是顯示的，瀏覽器點下去焦點會直接落在它身上 */
  const openEdit = async (tagIndex: number) => {
    const value = ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[tagIndex]
    await value.trigger('click')
    await sleep(100)
    const input = value.find<HTMLInputElement>('.v-tag__value--input')
    if (input.exists() && input.element.style.display !== 'none') {
      input.element.focus()
    }
    return input
  }

  /** 進入編輯後從下拉選單挑一個值；比照瀏覽器，按下 option 時焦點先移到 option（輸入框失焦）才 click */
  const editValue = async (tagIndex: number, value: string) => {
    await openEdit(tagIndex)
    ;(ms.option(value).element as HTMLElement).focus()
    await ms.clickOption(value)
  }

  it('merge 開啟時（預設），改過值之後再編輯，輸入框顯示的是目前的值', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOption('18')
    await editValue(0, '30')
    const input = await openEdit(0)

    expect(input.element.value).toBe('30')
  })

  it('刪掉前面的 tag 後，編輯後面的 tag 改的是它自己', async () => {
    ms = mountMultiselect(SLOT, { merge: false })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Age')
    await ms.clickOption('18')
    await ms.wrapper
      .find('.v-tags-multiselect__tags .v-tag .v-partial__close-icon')
      .trigger('click')
    await flushPromises()
    await editValue(0, '30')

    expect(ms.tags()).toEqual(['Age 30'])
    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '30' }])
  })
})

describe('就地編輯 custom 值：用輸入框改寫', () => {
  const SLOT = `
    <v-tag-dropdown value="age" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18"><b>18</b></v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

  /** 點第 index 個 tag 的值進入編輯，焦點放進它的輸入框；之後馬上按鍵，不等任何計時器 */
  const openEdit = async (index: number) => {
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[index].trigger('click')
    await sleep(50)
    const input = ms.wrapper.findAll<HTMLInputElement>(
      '.v-tags-multiselect__tags .v-tag__value--input'
    )[index]
    input.element.focus()
    await flushPromises()
    return input
  }

  const modelEmits = () => (ms.app.emitted('update:modelValue') ?? []).length

  it('打字中途不寫回 v-model；按 Enter 才寫回，成為使用者輸入的純文字值', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOption('18')
    const input = await openEdit(0)
    const emitsBefore = modelEmits()

    await input.setValue('2')
    await input.setValue('20')
    await input.setValue('200')
    await flushPromises()
    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '18' }])
    expect(modelEmits()).toBe(emitsBefore)

    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()
    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '200', custom: true }])
    expect(modelEmits()).toBe(emitsBefore + 1)
  })

  it('改了又改回原本的值：tag 沒變，option 的 HTML 保留', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOption('18')
    const input = await openEdit(0)

    await input.setValue('20')
    await input.setValue('18')
    input.element.blur()
    await sleep(100)

    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '18' }])
    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value--content').html()).toContain(
      '<b>18</b>'
    )
  })

  it('失焦也會確認編輯', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'age', operator: '=', value: '20' }] })
    await ms.focus()
    const input = await openEdit(0)

    await input.setValue('25')
    input.element.blur()
    await sleep(100)

    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '25', custom: true }])
  })

  it('失焦時值和別的 tag 重複：編輯不生效，原本的 tag 留著', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await ms.focus()
    const input = await openEdit(1)

    await input.setValue('20')
    input.element.blur()
    await sleep(100)

    expect(ms.tags()).toEqual(['Age 20', 'Age 30'])
    expect(ms.lastModel()).toBeUndefined()
  })

  it('Enter 時值和別的 tag 重複：留在編輯中，不寫回', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await ms.focus()
    const input = await openEdit(1)

    await input.setValue('20')
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()

    expect(ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].classes()).toContain(
      'editing'
    )
    expect(ms.lastModel()).toBeUndefined()
  })

  it('編輯中直接點另一個 tag：輸入的值寫回原本那個 tag', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await ms.focus()
    const input = await openEdit(0)

    await input.setValue('25')
    // 先換編輯對象、焦點才移過去（輸入框此時才失焦），比照點 tag 的順序
    await openEdit(1)

    expect(ms.tags()).toEqual(['Age 25', 'Age 30'])
    expect(ms.model).toEqual([
      { key: 'age', operator: '=', value: '25', custom: true },
      { key: 'age', operator: '=', value: '30', custom: true }
    ])
  })
})

describe('就地編輯時的按鍵：依事件來源判斷，不靠計時鎖', () => {
  const SLOT = `
    <v-tag-dropdown value="age" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18">18</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const press = (el: Element, type: 'keydown' | 'keyup', key: string) =>
    el.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
  const editingInput = () =>
    ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
  const editingText = () => ms.wrapper.find('.v-tag.editing').text().replace(/\s+/g, ' ').trim()

  const TWO_TAGS = {
    model: [
      { key: 'age', operator: '=', value: '20' },
      { key: 'age', operator: '=', value: '30' }
    ]
  }

  /** 點第 index 個 tag 的值進入編輯，等焦點進到輸入框後馬上回傳（不等其他計時器） */
  const openEdit = async (index: number) => {
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[index].trigger('click')
    await sleep(50)
    const input = editingInput()
    input.element.focus()
    await flushPromises()
    return input
  }

  it('進入編輯後馬上按 Backspace：只交給輸入框，不退回、不刪 tag', async () => {
    ms = mountMultiselect(SLOT, { merge: false }, TWO_TAGS)
    await ms.focus()
    const input = await openEdit(1)

    press(input.element, 'keydown', 'Backspace')
    press(input.element, 'keyup', 'Backspace')
    await sleep(150)

    expect(ms.tags()).toEqual(['Age 20', 'Age 30'])
    expect(editingText()).toContain('30')
    expect(ms.lastModel()).toBeUndefined()
  })

  it('從主輸入框按 ← 進入編輯：按久一點才放開，也不會再切到前一個 tag', async () => {
    ms = mountMultiselect(SLOT, { merge: false }, TWO_TAGS)
    await ms.focus()

    press(ms.input.element, 'keydown', 'ArrowLeft')
    await sleep(300)
    const input = editingInput()
    expect(document.activeElement).toBe(input.element)
    input.element.setSelectionRange(0, 0)
    press(input.element, 'keyup', 'ArrowLeft')
    await sleep(300)

    expect(editingText()).toContain('30')
  })

  it('輸入框游標在最前面時按 ←：移到前一個 tag', async () => {
    ms = mountMultiselect(SLOT, { merge: false }, TWO_TAGS)
    await ms.focus()
    const input = await openEdit(1)

    input.element.setSelectionRange(0, 0)
    press(input.element, 'keydown', 'ArrowLeft')
    press(input.element, 'keyup', 'ArrowLeft')
    await sleep(300)

    expect(editingText()).toContain('20')
  })

  it('編輯時用 ↓ 選到 option 再按 Enter：選取該 option，不再寫回輸入框的值', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'age', operator: '=', value: '20' }] })
    await ms.focus()
    const input = await openEdit(0)

    await input.setValue('25')
    press(input.element, 'keydown', 'ArrowDown')
    await flushPromises()
    press(input.element, 'keydown', 'Enter')
    press(input.element, 'keyup', 'Enter')
    await sleep(150)

    expect(ms.model).toEqual([{ key: 'age', operator: '=', value: '18' }])
  })
})

describe('conjunction AND：用過的 key 就算選完', () => {
  const COUNTRY = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('有多個運算子的 dropdown 用過之後，全部選完時 placeholder 顯示 selectDone 的文字', async () => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="age" :operators="['=', '>']">
         <v-tag-option title>Age</v-tag-option>
         <v-tag-option value="18">18</v-tag-option>
       </v-tag-dropdown>${COUNTRY}`,
      { conjunction: 'AND' }
    )
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('>')
    await ms.clickOption('18')
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.input.element.placeholder).toBe('All options selected')
  })

  it('custom dropdown 用過之後也算選完，tag 的值仍可編輯', async () => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="age" custom>
         <v-tag-option title>Age</v-tag-option>
         <v-tag-option value="18">18</v-tag-option>
       </v-tag-dropdown>${COUNTRY}`,
      { conjunction: 'AND' }
    )
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOption('18')
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.input.element.placeholder).toBe('All options selected')

    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 100))
    const input = ms.wrapper.find<HTMLInputElement>(
      '.v-tags-multiselect__tags .v-tag__value--input'
    )
    input.element.focus()
    await new Promise((resolve) => setTimeout(resolve, 150))
    await input.setValue('20')
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()

    expect(ms.model).toEqual([
      { key: 'age', operator: '=', value: '20', custom: true },
      { key: 'country', operator: '=', value: 'tw' }
    ])
  })
})

describe('src 審查：高優先修正', () => {
  const SLOT = `
    <v-tag-dropdown value="country" class="my-class">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp" disabled>Japan</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('刪光 tag 後 placeholder 回到 initial（刪除留洞，tags.length 不會變小）', async () => {
    ms = mountMultiselect(SLOT, { placeholders: { initial: 'Start here' } })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(ms.input.element.placeholder).not.toBe('Start here')

    await ms.wrapper
      .find('.v-tags-multiselect__tags .v-tag .v-partial__close-icon')
      .trigger('click')
    await flushPromises()

    expect(ms.tags()).toEqual([])
    expect(ms.input.element.placeholder).toBe('Start here')
  })

  it('tag 只帶使用者給 dropdown 的 class，不帶 v-dropdown 自己的 class', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').classes()).toEqual([
      'v-tag',
      'my-class'
    ])
  })

  it('option 一律不進 Tab 順序（disabled 的也一樣）', async () => {
    ms = mountMultiselect(SLOT)

    expect(ms.option('Taiwan').attributes('tabindex')).toBe('-1')
    expect(ms.option('Japan').attributes('tabindex')).toBe('-1')
  })

  it.each([
    [true, '-1'],
    [false, '0']
  ])(
    'disabled: %s 時輸入框的 tabindex 為 %s，根元素一律不在 Tab 順序',
    async (disabled, tabindex) => {
      ms = mountMultiselect(SLOT, { disabled })

      expect(ms.wrapper.find('.v-tags-multiselect').attributes('tabindex')).toBe('-1')
      expect(ms.input.attributes('tabindex')).toBe(tabindex)
    }
  )
})

describe('src 審查：中優先修正', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => {
    vi.restoreAllMocks()
    ms?.unmount()
  })

  /** 回傳派送當下預設行為是否被擋掉（事件處理完後才呼叫的 preventDefault 不算） */
  const pressArrowLeft = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      bubbles: true,
      cancelable: true
    })
    return !ms.input.element.dispatchEvent(event)
  }

  it('主輸入框有字時，← 只移動游標：不進入 tag 編輯、不清掉輸入', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.type('ja')

    const prevented = pressArrowLeft()
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(prevented).toBe(false)
    expect(ms.wrapper.findAll('.v-tag.editing')).toHaveLength(0)
    expect(ms.input.element.value).toBe('ja')
  })

  it('主輸入框沒字時，← 進入最後一個 tag 的編輯，且同步擋掉預設行為', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const prevented = pressArrowLeft()
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(prevented).toBe(true)
    expect(ms.wrapper.findAll('.v-tag.editing')).toHaveLength(1)
  })

  it('鎖定時刪除 tag：不刪、也不在沒開 debugLog 時印 console', async () => {
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {})
    ms = mountMultiselect(
      SLOT,
      { disabled: true },
      { model: [{ key: 'country', operator: '=', value: 'tw' }] }
    )
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))

    const close = ms.wrapper.find('.v-tags-multiselect__tags .v-partial__close-icon')
    expect(close.attributes('disabled')).toBeUndefined()
    await close.trigger('click')

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(consoleLog).not.toHaveBeenCalled()
  })
})

describe('src 審查：props 響應性與註冊（中優先 7、8）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('data mode：整個換掉 options 後，新的 dropdown 會出現並可選取', async () => {
    const wrapper = mount(vTagsMultiselect, {
      props: { options: { country: ['Taiwan'] } as OptionsInput },
      attachTo: document.body
    })
    await wrapper.setProps({ options: { country: ['Taiwan'], color: ['Red'] } as OptionsInput })
    await flushPromises()

    const texts = wrapper.findAll('.v-option').map((o) => o.text())
    expect(texts).toContain('Red')
    wrapper.unmount()
  })

  it('data mode：dropdown 少了 values 不會讓整個元件渲染失敗', async () => {
    const wrapper = mount(vTagsMultiselect, {
      props: {
        options: [
          { value: 'broken' },
          { value: 'country', values: ['Taiwan'] }
        ] as unknown as OptionsInput
      },
      attachTo: document.body
    })
    await flushPromises()

    expect(wrapper.findAll('.v-option').map((o) => o.text())).toContain('Taiwan')
    wrapper.unmount()
  })

  it('dropdown 的 value 掛載後改變：註冊跟著搬到新的 key', async () => {
    const state = reactive({ key: 'country' })
    ms = mountMultiselect(
      `<v-tag-dropdown :value="state.key">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state }
    )
    await ms.focus()
    state.key = 'nation'
    await flushPromises()
    await ms.setModel([{ key: 'nation', operator: '=', value: 'tw' }])

    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('option 的 value 掛載後改變：搜尋與外部 v-model 都用新的 value', async () => {
    const state = reactive({ value: 'formosa' })
    ms = mountMultiselect(
      `<v-tag-dropdown value="place">
        <v-tag-option title>Place</v-tag-option>
        <v-tag-option :value="state.value">Island</v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state }
    )
    await ms.focus()
    state.value = 'ilha'
    await flushPromises()

    await ms.type('ilha')
    expect(ms.isHidden('Island')).toBe(false)

    await ms.setModel([{ key: 'place', operator: '=', value: 'ilha' }])
    expect(ms.tags()).toEqual(['Place Island'])
  })

  it('重複的 option（value 與內容都相同）後掛載的會被隱藏', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country" display-all>
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()

    const taiwans = ms.wrapper.findAll('.v-option').filter((o) => o.text() === 'Taiwan')
    expect(taiwans.map((o) => o.classes().includes('hidden'))).toEqual([false, true])
  })

  it('status 內容沒變時不重複 emit', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.type('T')
    await ms.type('Ta')

    const emitted = (ms.app.emitted('status') ?? []).map(([value]) => (value as string[]).join())
    expect(emitted.filter((value) => value === 'searching,selecting')).toHaveLength(1)
    expect(emitted.some((value, i) => i > 0 && value === emitted[i - 1])).toBe(false)
  })
})

describe('src 審查：tag 穩定 id 與重複判斷（中優先 9、12）', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('用 Enter 建立 tag 時不會建出重複的（沒有 key 的、custom 的）', async () => {
    // OR：同一個 key 可以再選，第二輪才點得到 Color
    ms = mountMultiselect(SLOT, { merge: false, conjunction: 'OR' })
    await ms.focus()
    for (let i = 0; i < 2; i++) {
      await ms.type('abc')
      await ms.press('Enter')
      await ms.focus()
      await ms.clickOption('Color')
      await ms.type('red')
      await ms.press('Enter')
      await ms.focus()
    }

    expect(ms.tags()).toEqual(['abc', 'Color red'])
    expect(ms.input.element.value).toBe('')
  })

  it('pushTag() 不會建出重複的沒有 key 的 tag', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.pushTag({ value: 'abc' })
    await ms.pushTag({ value: 'abc' })

    expect(ms.tags()).toEqual(['abc'])
  })

  // 重複只由 setTagToTags／updateTag 擋，下面是各自沒檢查、靠它擋下來的路徑
  it('v-model 沒給運算子與明寫第一個運算子算同一個 tag', async () => {
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="age" :operators="['!=', '=']">
        <v-tag-option title>Age</v-tag-option>
        <v-tag-option value="18">18</v-tag-option>
      </v-tag-dropdown>
    `,
      { merge: false },
      {
        model: [{ key: 'age', value: '18' } as never, { key: 'age', operator: '!=', value: '18' }]
      }
    )
    await ms.focus()

    expect(ms.tags()).toEqual(['Age != 18'])
  })

  it('同 value 的兩個 option 都設 selected：只建一個 tag', async () => {
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw" selected>Taiwan</v-tag-option>
        <v-tag-option value="tw" selected>臺灣</v-tag-option>
      </v-tag-dropdown>
    `,
      { merge: false }
    )
    await flushPromises()

    // 顯示哪一個 option 的內容不保證（同 value 的 option 互相覆蓋），只確認只有一個
    expect(ms.tags()).toHaveLength(1)
    expect(ms.lastModel()).toEqual([{ key: 'country', operator: '=', value: 'tw' }])
  })

  it('編輯 tag 時 pushTag() 給它自己原本的值：不算重複', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'color', operator: '=', value: 'red' },
          { key: 'color', operator: '=', value: 'blue' }
        ]
      }
    )
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await flushPromises()
    await ms.pushTag({ value: 'blue', html: '<i class="blue"></i>' })

    expect(ms.wrapper.find('.v-tags-multiselect__tags i.blue').exists()).toBe(true)
  })

  it('編輯 tag 時 pushTag() 給別的 tag 的值：不改', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'color', operator: '=', value: 'red' },
          { key: 'color', operator: '=', value: 'blue' }
        ]
      }
    )
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await flushPromises()
    await ms.pushTag({ value: 'red' })

    expect(ms.tags()).toEqual(['Color red', 'Color blue'])
  })

  it('刪掉前面的 tag 後，後面 tag 的元件不會被改拿去顯示別的 tag', async () => {
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'country', operator: '=', value: 'tw' },
          { key: 'color', operator: '=', value: 'red' }
        ]
      }
    )
    await ms.focus()
    const second = ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag')[1].element

    await ms.wrapper
      .find('.v-tags-multiselect__tags .v-tag .v-partial__close-icon')
      .trigger('click')
    await flushPromises()

    const remaining = ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag')
    expect(remaining).toHaveLength(1)
    expect(remaining[0].element).toBe(second)
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red', custom: true }])
    expect(ms.app.emitted('remove-tag')).toEqual([[{ key: 'country', operator: '=', value: 'tw' }]])
  })
})

describe('src 審查：option 註冊表與子元件不直接改狀態（中優先 11）', () => {
  const SLOT = `
    <v-tag-dropdown value="color" custom class="palette">
      <v-tag-option title>Color</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name" custom>
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="eren"><b>Eren</b></v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('沒先選標題就 pushTag({ key, html })：html 不會被丟掉', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.pushTag({ key: 'color', value: 'red', html: '<span class="swatch"></span>' })

    expect(ms.wrapper.find('.v-tags-multiselect__tags .swatch').exists()).toBe(true)
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red' }])
  })

  it('pushTag() 建立的 tag 保留 dropdown 的 class', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Color')
    await ms.pushTag({ key: 'color', value: 'red' })

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').classes()).toContain('palette')
  })

  it('重複的 option 只有一個會回應 pushTag()', async () => {
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `,
      { merge: false }
    )
    await ms.focus()
    await ms.pushTag({ key: 'country', value: 'tw' })

    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('就地編輯 custom 值時輸入既有 option 的 value 按 Enter：改用該 option 的 HTML', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'name', operator: '=', value: 'Levi' }] })
    await ms.focus()
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 150))

    const input = ms.wrapper.find<HTMLInputElement>(
      '.v-tags-multiselect__tags .v-tag__value--input'
    )
    input.element.focus()
    await new Promise((resolve) => setTimeout(resolve, 150))
    await input.setValue('eren')
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()

    expect(ms.wrapper.find('.v-tags-multiselect__tags .v-tag').html()).toContain('<b>Eren</b>')
    expect(ms.model).toEqual([{ key: 'name', operator: '=', value: 'eren' }])
  })
})

describe('src 審查：option 內容／class 變動與鍵盤高亮（中優先 10）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('option 與標題的內容在掛載後改變（例如切換語系）：搜尋與新的 tag 用新內容', async () => {
    const state = reactive({ title: 'Country', taiwan: 'Taiwan' })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>{{ state.title }}</v-tag-option>
        <v-tag-option value="tw">{{ state.taiwan }}</v-tag-option>
        <v-tag-option value="jp">Japan</v-tag-option>
      </v-tag-dropdown>
    `,
      {},
      { state }
    )
    await ms.focus()
    state.title = '國家'
    state.taiwan = '臺灣'
    await flushPromises()

    await ms.type('臺')
    expect(ms.isHidden('臺灣')).toBe(false)
    expect(ms.isHidden('Japan')).toBe(true)

    await ms.clickOption('臺灣')
    expect(ms.tags()).toEqual(['國家 臺灣'])
  })

  it('dropdown 的 class 在掛載後改變：新的 tag 用新 class', async () => {
    const state = reactive({ theme: 'old-theme' })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country" :class="state.theme">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `,
      {},
      { state }
    )
    await ms.focus()
    state.theme = 'new-theme'
    await flushPromises()

    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    const classes = ms.wrapper.find('.v-tags-multiselect__tags .v-tag').classes()
    expect(classes).toContain('new-theme')
    expect(classes).not.toContain('old-theme')
  })

  it('鍵盤選到的 option 重新渲染後仍保持高亮，Enter 可選取', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.press('ArrowDown')
    const option = ms.option('Country')
    expect(option.classes()).toContain('hover')

    // 滑鼠經過再離開：option 的 class 會被 Vue 重新渲染
    await option.trigger('mouseover')
    await option.trigger('mouseleave')
    expect(option.classes()).toContain('hover')

    await ms.press('Enter')
    expect(ms.stash()).toBe('Country')
  })

  it('按上下鍵時清掉滑鼠停留的高亮，只留一個', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
      <v-tag-dropdown value="color">
        <v-tag-option title>Color</v-tag-option>
        <v-tag-option value="red">Red</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.option('Color').trigger('mouseover')
    expect(ms.option('Color').classes()).toContain('hover')
    await ms.press('ArrowDown')

    expect(ms.wrapper.findAll('.v-option.hover').map((o) => o.text())).toEqual(['Country'])
  })
})

describe('切換語系後已建立的 tag 也換成新內容', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const mountWithState = (state: Record<string, unknown>, props = {}) =>
    mountMultiselect(
      `
      <v-tag-dropdown value="country" :operators="[{ value: '=', label: state.is }, { value: '!=', label: state.isNot }]">
        <v-tag-option title>{{ state.title }}</v-tag-option>
        <v-tag-option value="tw">{{ state.taiwan }}</v-tag-option>
        <v-tag-option value="jp">Japan</v-tag-option>
      </v-tag-dropdown>
      <v-tag-dropdown value="color" custom>
        <v-tag-option title>{{ state.color }}</v-tag-option>
      </v-tag-dropdown>
    `,
      { merge: false, ...props },
      { state }
    )

  it('標題、值、運算子的 HTML 都更新；v-model 不變', async () => {
    const state = reactive({
      title: 'Country',
      taiwan: 'Taiwan',
      is: 'is',
      isNot: 'is not',
      color: 'Color'
    })
    ms = mountWithState(state)
    await ms.setModel([
      { key: 'country', operator: '!=', value: 'tw' },
      { key: 'color', operator: '=', value: 'red' }
    ])
    expect(ms.tags()).toEqual(['Country is not Taiwan', 'Color red'])
    const model = JSON.stringify(ms.model)

    Object.assign(state, { title: '國家', taiwan: '臺灣', isNot: '不是', color: '顏色' })
    await flushPromises()
    await flushPromises()

    expect(ms.tags()).toEqual(['國家 不是 臺灣', '顏色 red'])
    expect(JSON.stringify(ms.model)).toBe(model)
  })

  it('pushTag() 自帶的 HTML 不會被蓋掉', async () => {
    const state = reactive({
      title: 'Country',
      taiwan: 'Taiwan',
      is: 'is',
      isNot: 'is not',
      color: 'Color'
    })
    ms = mountWithState(state)
    await ms.focus()
    await ms.pushTag({ key: 'color', value: 'red', titleHtml: '<i>Paint</i>', html: '<b>Red</b>' })

    state.color = '顏色'
    await flushPromises()
    await flushPromises()

    expect(ms.tags()).toEqual(['Paint Red'])
  })
})

describe('option 內嵌元件的按鍵交給元件自己處理', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  // 比照文件 pushTag() 的用法：option 裡放輸入框（例如 DatePicker），選完標題後在裡面輸入
  const mountWithInnerInput = async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
      <v-tag-dropdown value="date">
        <v-tag-option title>Date</v-tag-option>
        <v-tag-option><input class="inner" value="2024-01"></v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Date')
    const inner = ms.wrapper.find<HTMLInputElement>('input.inner')
    inner.element.focus()
    return inner.element
  }

  const pressIn = async (target: HTMLElement, key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    await flushPromises()
    return event
  }

  it('Backspace 不被攔：不清掉暫存 tag、不刪 tag', async () => {
    const inner = await mountWithInnerInput()

    const first = await pressIn(inner, 'Backspace')
    const second = await pressIn(inner, 'Backspace')

    expect(first.defaultPrevented).toBe(false)
    expect(second.defaultPrevented).toBe(false)
    expect(ms.stash()).toBe('Date')
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('左右鍵不切換 tag、上下鍵不移動選單反白、Enter 不被攔', async () => {
    const inner = await mountWithInnerInput()

    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Enter']) {
      const event = await pressIn(inner, key)
      expect(event.defaultPrevented, key).toBe(false)
    }

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.input.attributes('aria-activedescendant')).toBeUndefined()
    expect(ms.stash()).toBe('Date')
  })

  it('本元件放在別的 option 裡時，自己的輸入框照常處理按鍵', async () => {
    const wrapper = mount(
      {
        components: { vTagsMultiselect },
        template: `
          <div class="v-option outer-option">
            <v-tags-multiselect v-model="model">
              <v-tag-dropdown value="country">
                <v-tag-option title>Country</v-tag-option>
                <v-tag-option value="tw">Taiwan</v-tag-option>
              </v-tag-dropdown>
            </v-tags-multiselect>
          </div>
        `,
        data: () => ({ model: [{ key: 'country', operator: '=', value: 'tw' }] })
      },
      { attachTo: document.body, global: { components: { vTagDropdown, vTagOption } } }
    )
    await flushPromises()
    const input = wrapper.find<HTMLInputElement>('input[type=search]').element
    input.focus()

    const event = await pressIn(input, 'Backspace')

    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.findAll('.v-tags-multiselect__tags .v-tag')).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('輸入法組字中的按鍵交給輸入法', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="age" custom>
      <v-tag-option title>Age</v-tag-option>
    </v-tag-dropdown>
  `

  // macOS 的 Chrome：組字中送真正的 key 並帶 isComposing；Safari 確認選字的 Enter：isComposing 為 false、keyCode 229
  const imeEvent = (type: string, key: string, kind: 'composing' | 'safari' = 'composing') => {
    const event = new KeyboardEvent(type, {
      key,
      bubbles: true,
      cancelable: true,
      isComposing: kind == 'composing'
    })
    if (kind == 'safari') Object.defineProperty(event, 'keyCode', { value: 229 })
    return event
  }

  it('主輸入框空著、組字中按 Backspace：不刪 tag', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()

    ms.input.element.dispatchEvent(imeEvent('keydown', 'Backspace'))
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('組字中按 Enter、Safari 確認選字的 Enter：不建立 tag', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.type('abc')

    ms.input.element.dispatchEvent(imeEvent('keydown', 'Enter'))
    await flushPromises()
    ms.input.element.dispatchEvent(imeEvent('keydown', 'Enter', 'safari'))
    await flushPromises()

    expect(ms.tags()).toEqual([])
    expect(ms.input.element.value).toBe('abc')
  })

  it('組字中按方向鍵：不切換 tag、不移動選單反白', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()

    ms.input.element.dispatchEvent(imeEvent('keydown', 'ArrowLeft'))
    ms.input.element.dispatchEvent(imeEvent('keydown', 'ArrowDown'))
    await flushPromises()

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.input.attributes('aria-activedescendant')).toBeUndefined()
  })

  it('就地編輯 tag：組字中的 Backspace 不刪 tag、確認選字的 Enter 不結束編輯', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.type('18')
    await ms.press('Enter')
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 100))
    const input = ms.wrapper.find<HTMLInputElement>(
      '.v-tags-multiselect__tags .v-tag__value--input'
    )
    input.element.focus()
    await input.setValue('')

    // 組字中 v-model 不更新，輸入框看起來是空的；macOS 確認選字後的 keyup 已不在組字中
    for (const key of ['Backspace', 'Backspace', 'Enter']) {
      input.element.dispatchEvent(imeEvent('keydown', key))
      input.element.dispatchEvent(
        new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true })
      )
      await flushPromises()
    }

    expect(ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag')).toHaveLength(1)
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(true)
  })
})

describe('expose 的 clearInput()', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('只清空輸入框的文字，tag 留著', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
        <v-tag-option value="jp">Japan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.type('jap')

    ;(ms.app.vm as unknown as { clearInput: () => void }).clearInput()
    await flushPromises()

    expect(ms.input.element.value).toBe('')
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })
})

describe('expose 的 focus()／blur() 移動焦點', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
  `
  const call = async (name: 'focus' | 'blur') => {
    ;(ms.app.vm as unknown as Record<string, () => void>)[name]()
    await flushPromises()
  }

  it('focus()：焦點進主輸入框、選單打開', async () => {
    ms = mountMultiselect(SLOT)

    await call('focus')

    expect(document.activeElement).toBe(ms.input.element)
    expect(ms.input.attributes('aria-expanded')).toBe('true')
  })

  it('disabled 時 focus() 不動', async () => {
    ms = mountMultiselect(SLOT, { disabled: true })

    await call('focus')

    expect(document.activeElement).not.toBe(ms.input.element)
    expect(ms.input.attributes('aria-expanded')).toBe('false')
  })

  it('blur()：焦點離開主輸入框、選單關閉，之後也不會再打開', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')

    await call('blur')
    await new Promise((resolve) => setTimeout(resolve, 200))
    await flushPromises()

    expect(document.activeElement).not.toBe(ms.input.element)
    expect(ms.input.attributes('aria-expanded')).toBe('false')
    expect(ms.stash()).toBeNull()
  })

  it('編輯 tag 時 blur()：編輯中的輸入框也失去焦點', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="age" custom>
        <v-tag-option title>Age</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.type('18')
    await ms.press('Enter')
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 100))
    const input = ms.wrapper.find<HTMLInputElement>(
      '.v-tags-multiselect__tags .v-tag__value--input'
    )
    input.element.focus()

    await call('blur')

    expect(document.activeElement).not.toBe(input.element)
    expect(ms.app.element.contains(document.activeElement)).toBe(false)
  })
})

describe('hidden dropdown 的 option 鍵盤選不到', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('上下鍵略過 hidden dropdown，Enter 選到的是看得到的 option', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="secret" hidden>
        <v-tag-option title>Secret</v-tag-option>
        <v-tag-option value="s1">S1</v-tag-option>
      </v-tag-dropdown>
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>
    `)
    await ms.focus()

    await ms.press('ArrowDown')
    const id = ms.input.attributes('aria-activedescendant')
    expect(id && document.getElementById(id)?.textContent?.trim()).toBe('Country')

    await ms.press('Enter')
    expect(ms.stash()).toBe('Country')
  })

  it('外部 v-model 設給 hidden dropdown 的 tag 照常顯示', async () => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="secret" hidden>
         <v-tag-option title>Secret</v-tag-option>
         <v-tag-option value="s1">S1</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [{ key: 'secret', operator: '=', value: 's1' }] }
    )
    await flushPromises()

    expect(ms.tags()).toEqual(['Secret S1'])
  })
})

describe('下拉選單位置不在掛載時寫死', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const dropdownStyle = () =>
    ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns').element.style

  // jsdom 沒有版面，量到的高度都是 0，等同放在一開始隱藏（display: none）的 modal 裡
  it('沒在編輯時接在輸入框下方（top: 100%），編輯 tag 結束後也回到這裡', async () => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option value="tw">Taiwan</v-tag-option>
         <v-tag-option value="jp">Japan</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [{ key: 'country', operator: '=', value: 'tw' }] }
    )
    await flushPromises()
    expect(dropdownStyle().top).toBe('100%')

    await ms.focus()
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await flushPromises()
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(true)

    await ms.clickOption('Japan')
    expect(ms.tags()).toEqual(['Country Japan'])
    expect(dropdownStyle().top).toBe('100%')
    // 用邏輯屬性接在輸入框的起點（RTL 時靠右），不留編輯時量到的 left
    expect(dropdownStyle().insetInlineStart).toBe('0px')
    expect(dropdownStyle().left).toBe('')
  })
})

describe('create=false 且選項還沒載入', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('不顯示 finish 的文字、輸入框不鎖；載入並選完後才是 finish', async () => {
    const state = reactive({ ready: false })
    ms = mountMultiselect(
      `<v-tag-dropdown v-if="state.ready" value="country">
         <v-tag-option title>Country</v-tag-option>
         <v-tag-option value="tw">Taiwan</v-tag-option>
       </v-tag-dropdown>`,
      { creatable: false, placeholders: { initial: 'Pick one' } },
      { state }
    )
    await ms.focus()

    expect(ms.input.attributes('placeholder')).toBe('Pick one')
    expect(ms.input.element.readOnly).toBe(false)

    state.ready = true
    await flushPromises()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.input.attributes('placeholder')).toBe('Nothing more to add')
    expect(ms.input.element.readOnly).toBe(true)
    const statuses = (ms.app.emitted('status') ?? []) as StatusValue[][][]
    expect(statuses[statuses.length - 1][0]).toContain('finish')
    expect(statuses.flat(2)).not.toContain('select-done')
  })
})

describe('conjunction 為 null 時點 OR：只列出用過的 key', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
      <v-tag-option value="kr">Korea</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  /** 畫面上看得到的 option（自己沒隱藏、所屬 dropdown 也沒隱藏） */
  const visible = () =>
    ms.wrapper
      .findAll('.v-option')
      .filter(
        (o) =>
          !o.classes().includes('hidden') &&
          (o.element as HTMLElement).closest('.v-dropdown.hidden') == null
      )
      .map((o) => o.text().trim())

  const pickTaiwanThenOR = async () => {
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(visible()).toEqual(['OR', 'Name'])
    await ms.clickSystemOption('conjunction')
  }

  it('點 OR 後只列出用過的 key 與返回；選完一個值就回到一般清單', async () => {
    ms = mountMultiselect(SLOT)
    await pickTaiwanThenOR()
    expect(visible()).toEqual(['Undo', 'Country'])

    await ms.clickOption('Country')
    await ms.clickOption('Japan')

    expect(ms.tags()).toEqual(['Country Taiwan Japan'])
    expect(visible()).toEqual(['OR', 'Name'])
  })

  it('返回一次退一步：先退回選標題前的 OR 清單，再退出 OR', async () => {
    ms = mountMultiselect(SLOT)
    await pickTaiwanThenOR()
    await ms.clickOption('Country')

    await ms.clickSystemOption('undo')
    expect(visible()).toEqual(['Undo', 'Country'])

    await ms.clickSystemOption('undo')
    expect(visible()).toEqual(['OR', 'Name'])
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('Backspace 同返回：標題 → OR 清單 → 一般清單，tag 都留著', async () => {
    ms = mountMultiselect(SLOT)
    await pickTaiwanThenOR()
    await ms.clickOption('Country')

    await ms.press('Backspace')
    expect(visible()).toEqual(['Undo', 'Country'])

    await ms.press('Backspace')
    expect(visible()).toEqual(['OR', 'Name'])
    expect(ms.tags()).toEqual(['Country Taiwan'])
  })

  it('OR 清單裡搜尋：只比對用過的 key', async () => {
    ms = mountMultiselect(SLOT)
    await pickTaiwanThenOR()

    await ms.type('a')

    expect(visible()).not.toContain('Name')
    expect(visible()).not.toContain('Amy')
    expect(visible()).toContain('Country')
  })

  it('只有從輸入框直接建立的 tag（沒有 key）時不出現 OR', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.type('hello')
    await ms.press('Enter')

    expect(ms.tags()).toEqual(['hello'])
    expect(visible()).not.toContain('OR')
  })

  it('全用鍵盤：選 OR、標題、值之後回到一般清單', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    await ms.press('ArrowDown')
    await ms.press('Enter')
    expect(visible()).toEqual(['Undo', 'Country'])

    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    await ms.press('Enter')
    expect(ms.stash()).toContain('Country')

    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    await ms.press('Enter')

    expect(ms.tags()).toEqual(['Country Taiwan Japan'])
    expect(visible()).toEqual(['OR', 'Name'])
  })

  it('鍵盤 Enter 選返回：只退回一步，不會接著點下 OR', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickOption('Name')

    await ms.press('ArrowDown')
    await ms.press('Enter')

    expect(ms.stash()).toBeNull()
    expect(visible()).toEqual(['OR', 'Name'])
  })

  it('props.conjunction 固定為 OR：一律列出所有 key，沒有返回', async () => {
    ms = mountMultiselect(SLOT, { conjunction: 'OR' })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(visible()).toEqual(['Country', 'Name'])
  })
})

describe('conjunction 為 null：用過的 key 都不能再選時不出現 OR', () => {
  // 先選 Country → Taiwan，之後才把 Country 設成 hidden／disabled（例如依權限），或讓剩下的值停用
  const SLOT = `
    <v-tag-dropdown value="country" :hidden="state.hidden" :disabled="state.disabled">
      <v-tag-option title :disabled="state.titleDisabled">Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp" :disabled="state.restDisabled">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
      <v-tag-option value="bob">Bob</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const hasOR = () => ms.wrapper.find('.v-option.conjunction').exists()

  const mountAndPickTaiwan = async () => {
    const state = reactive({
      hidden: false,
      disabled: false,
      titleDisabled: false,
      restDisabled: false
    })
    ms = mountMultiselect(SLOT, {}, { state })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(hasOR()).toBe(true)
    return state
  }

  it.each([
    ['dropdown 設了 hidden', 'hidden'],
    ['dropdown 設了 disabled', 'disabled'],
    ['標題 option 停用', 'titleDisabled'],
    ['剩下的值都停用', 'restDisabled']
  ] as const)('%s', async (_, field) => {
    const state = await mountAndPickTaiwan()

    state[field] = true
    await flushPromises()
    expect(hasOR()).toBe(false)

    state[field] = false
    await flushPromises()
    expect(hasOR()).toBe(true)
  })

  it('另一個用過的 key 還能選：照樣出現 OR', async () => {
    const state = await mountAndPickTaiwan()
    await ms.clickOption('Name')
    await ms.clickOption('Amy')

    state.disabled = true
    await flushPromises()

    expect(hasOR()).toBe(true)
  })
})

describe('merge 後值之間的符號', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
  `
  const MODEL = [
    { key: 'country', operator: '=', value: 'tw' },
    { key: 'country', operator: '=', value: 'jp' }
  ]
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  // tag 在輸入框內（預設）與在輸入框外（tagPosition）是兩處渲染，兩處都要測
  it.each([{}, { tagPosition: 'top' }] as const)('預設是逗號 %o', async (position) => {
    ms = mountMultiselect(SLOT, { merge: true, ...position }, { model: MODEL })
    await flushPromises()

    const separator = ms.wrapper.find('.v-tag__separator')
    expect(separator.text()).toBe(',')
    expect(separator.classes()).toContain('v-tag__separator--comma')
  })

  it.each([{}, { tagPosition: 'top' }] as const)(
    'tag-separator slot 可以換掉，換掉後不套逗號的間距 %o',
    async (position) => {
      ms = mountMultiselect(
        `${SLOT}<template #tag-separator>&amp;</template>`,
        { merge: true, ...position },
        { model: MODEL }
      )
      await flushPromises()

      const separator = ms.wrapper.find('.v-tag__separator')
      expect(separator.text()).toBe('&')
      expect(separator.classes()).not.toContain('v-tag__separator--comma')
    }
  )
})

describe('conjunction 預設 null、tagPosition 預設 inline，1.x 的空字串視同預設', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it.each([
    ['不傳', {}],
    ['明確指定預設值', { conjunction: null, tagPosition: 'inline' }],
    ['空字串（1.x）', { conjunction: '', tagPosition: '' } as unknown as Partial<AppProps>]
  ] as const)('%s：用過的 key 隱藏、出現 OR；tag 在輸入框同一列', async (_, props) => {
    ms = mountMultiselect(SLOT, props)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(true)
    expect(ms.isHidden('Country')).toBe(true)
    expect(ms.wrapper.find('.v-tags-multiselect__main--tags .v-tag').exists()).toBe(true)
  })
})

describe('Undo／OR 點整個 option 都有作用（含 padding）', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('點 Undo option 本身（不是裡面的文字）退回選標題前', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')

    // 點 option 的 padding：事件目標是 .v-option 本身
    await ms.wrapper.find('.v-option.undo').trigger('click')

    expect(ms.isHidden('Country')).toBe(false)
    expect(ms.isHidden('Taiwan')).toBe(true)
    expect(ms.wrapper.find('.v-option.undo').exists()).toBe(false)
  })

  it('點 OR option 本身進入 OR 清單', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    await ms.wrapper.find('.v-option.conjunction').trigger('click')

    expect(ms.isHidden('Country')).toBe(false)
    expect(ms.isHidden('Name')).toBe(true)
  })

  it('鍵盤 Enter 選到 Undo／OR 時照樣作用', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.press('ArrowDown')
    await ms.press('Enter')
    expect(ms.isHidden('Name')).toBe(false)

    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.press('ArrowDown')
    await ms.press('Enter')
    expect(ms.isHidden('Country')).toBe(false)
    expect(ms.isHidden('Name')).toBe(true)
  })
})

describe('編輯中的 tag 被程式移除時結束編輯', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const last = <T>(name: string): T | undefined => {
    const events = ms.app.emitted(name)
    return events ? (events[events.length - 1][0] as T) : undefined
  }

  const editTaiwan = async () => {
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await flushPromises()
    expect(last<StatusValue[]>('status')).toContain('editing')
    expect(last('selecting-tag')).toEqual({ key: 'country', operator: '=', value: 'tw' })
  }

  /** 回到選標題：標題都列出、沒有暫存 tag 的值清單 */
  const expectBackToKey = () => {
    expect(last<StatusValue[]>('status')).not.toContain('editing')
    expect(last('selecting-tag')).toEqual({})
    expect(ms.wrapper.find('.v-tag.stash').exists()).toBe(false)
    expect(ms.isHidden('Country')).toBe(false)
    expect(ms.isHidden('Japan')).toBe(true)
  }

  it('clearTags()', async () => {
    ms = mountMultiselect(SLOT)
    await editTaiwan()

    ;(ms.app.vm as unknown as { clearTags: () => void }).clearTags()
    await flushPromises()

    expect(ms.tags()).toEqual([])
    expectBackToKey()
  })

  it('custom tag 的輸入框打字到一半時 clearTags()：tag 不會因失焦寫回而又出現', async () => {
    const errors: unknown[] = []
    ms = mountMultiselect(
      `<v-tag-dropdown value="color" custom><v-tag-option title>Color</v-tag-option></v-tag-dropdown>`,
      {},
      { errors }
    )
    await ms.pushTag({ key: 'color', value: 'red' })
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await flushPromises()
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag__value--input')
    input.element.focus()
    await input.setValue('blue')

    ;(ms.app.vm as unknown as { clearTags: () => void }).clearTags()
    await flushPromises()
    ;(document.activeElement as HTMLElement | null)?.blur()
    await flushPromises()

    expect(ms.tags()).toEqual([])
    expect(ms.model).toEqual([])
    expect(last<StatusValue[]>('status')).not.toContain('editing')
    expect(errors).toEqual([])
  })

  it('外部改 v-model', async () => {
    ms = mountMultiselect(SLOT)
    await editTaiwan()

    await ms.setModel([{ key: 'name', operator: '=', value: 'amy' }])

    expect(ms.tags()).toEqual(['Name Amy'])
    expectBackToKey()
  })
})

describe('data mode 的內部 class 不帶到 tag', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('tag 只帶使用者給 dropdown 的 class；dropdown 上的 data-dropdown 保留', async () => {
    ms = mountMultiselect('', {
      options: [
        {
          value: 'country',
          class: 'palette',
          values: [{ title: true, value: 'Country' }, 'Taiwan']
        }
      ]
    })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    const tagClasses = ms.wrapper.find('.v-tags-multiselect__tags .v-tag').classes()
    expect(tagClasses).toContain('palette')
    expect(tagClasses).not.toContain('data-dropdown')
    expect(ms.wrapper.find('.v-dropdown.palette').classes()).toContain('data-dropdown')
  })
})

describe('tag 的重複提示跟著 placeholders 更新', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('tag 建立後才改 placeholders.tagValueRepeat：提示顯示新文字', async () => {
    const props = reactive<Partial<AppProps>>({ merge: false, placeholders: {} })
    ms = mountMultiselect(
      `<v-tag-dropdown value="age" custom><v-tag-option title>Age</v-tag-option></v-tag-dropdown>`,
      props,
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await flushPromises()

    props.placeholders = { tagValueRepeat: 'Duplicate' }
    await flushPromises()

    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 50))
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
    input.element.focus()
    await input.setValue('20')
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()

    expect(ms.wrapper.find('.v-tag__value--warning').text()).toBe('Duplicate')
  })
})

describe('沒有任何 dropdown 時不算選完', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const lastStatus = () => {
    const events = ms.app.emitted('status')
    return events ? (events[events.length - 1][0] as StatusValue[]) : []
  }

  it('純 tags-input（沒有 dropdown）：建立 tag 後不顯示 All options selected、不送 select-done', async () => {
    ms = mountMultiselect('')
    await ms.focus()
    await ms.type('free')
    await ms.press('Enter')

    expect(ms.tags()).toEqual(['free'])
    expect(ms.input.attributes('placeholder')).toBe('')
    expect(lastStatus()).not.toContain('select-done')
  })

  it('選項還在載入（dropdown 之後才出現）：已有 tag 時不算選完，載入後照常', async () => {
    const state = reactive({ loaded: false })
    ms = mountMultiselect(
      `<v-tag-dropdown v-if="state.loaded" value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state, model: [{ key: null, operator: '=', value: 'free' }] }
    )
    await flushPromises()
    expect(ms.input.attributes('placeholder')).toBe('')
    expect(lastStatus()).not.toContain('select-done')

    state.loaded = true
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(ms.input.attributes('placeholder')).toBe('All options selected')
    expect(lastStatus()).toContain('select-done')
  })
})

describe('conjunction prop 隨時生效（外部控制）', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const lastStatus = () => {
    const events = ms.app.emitted('status')
    return events ? (events[events.length - 1][0] as StatusValue[]) : []
  }

  it('掛載時就是 AND：每個 key 都有值時，還沒 focus 就顯示 All options selected、送 select-done', async () => {
    ms = mountMultiselect(
      SLOT,
      { conjunction: 'AND' },
      {
        model: [
          { key: 'country', operator: '=', value: 'tw' },
          { key: 'name', operator: '=', value: 'amy' }
        ]
      }
    )
    await flushPromises()

    expect(ms.input.attributes('placeholder')).toBe('All options selected')
    expect(lastStatus()).toContain('select-done')
  })

  it('有焦點時改 prop：不用重新 focus 就生效', async () => {
    const props = reactive<Partial<AppProps>>({ conjunction: null })
    ms = mountMultiselect(SLOT, props)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    expect(ms.isHidden('Country')).toBe(true)

    props.conjunction = 'OR'
    await flushPromises()
    expect(ms.isHidden('Country')).toBe(false)
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(false)

    props.conjunction = 'AND'
    await flushPromises()
    expect(ms.isHidden('Country')).toBe(true)
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(false)
  })

  it('使用者點了 OR 後 prop 改變：以 prop 為準，改回 null 時不留著之前點的 OR', async () => {
    const props = reactive<Partial<AppProps>>({ conjunction: null })
    ms = mountMultiselect(SLOT, props)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')
    await ms.clickSystemOption('conjunction')
    expect(ms.isHidden('Name')).toBe(true)

    props.conjunction = 'AND'
    await flushPromises()
    expect(ms.isHidden('Name')).toBe(false)
    expect(ms.isHidden('Country')).toBe(true)

    props.conjunction = null
    await flushPromises()
    expect(ms.isHidden('Name')).toBe(false)
    expect(ms.isHidden('Country')).toBe(true)
    expect(ms.wrapper.find('.v-option.conjunction').exists()).toBe(true)
  })
})

describe('掛載後立刻 pushTag() 也對得到既有 option', () => {
  it('父層 onMounted 呼叫：選取該 option（顯示 option 的內容、不是 custom）', async () => {
    const Parent = {
      components: { vTagsMultiselect, vTagDropdown, vTagOption },
      data: () => ({ model: [] as unknown[] }),
      mounted(this: { $refs: { ms: { pushTag: (tag: object) => void } } }) {
        this.$refs.ms.pushTag({ key: 'country', value: 'tw' })
        this.$refs.ms.pushTag({ key: 'age', value: '30', operator: '>' })
      },
      template: `
        <v-tags-multiselect ref="ms" v-model="model">
          <v-tag-dropdown value="country">
            <v-tag-option title>Country</v-tag-option>
            <v-tag-option value="tw"><b>Taiwan</b></v-tag-option>
          </v-tag-dropdown>
          <v-tag-dropdown value="age" :operators="['=', '>']">
            <v-tag-option title>Age</v-tag-option>
            <v-tag-option value="30">thirty</v-tag-option>
          </v-tag-dropdown>
        </v-tags-multiselect>`
    }
    const wrapper = mount(Parent, { attachTo: document.body })
    await flushPromises()

    const tags = wrapper.findAll('.v-tags-multiselect__tags .v-tag')
    const text = (tag: (typeof tags)[number]) =>
      ['.v-tag__title', '.v-tag__operator', '.v-tag__value--content']
        .map((selector) => tag.find(selector))
        .filter((part) => part.exists())
        .map((part) => part.text().trim())
        .join(' ')
    expect(tags.map(text)).toEqual(['Country Taiwan', 'Age > thirty'])
    expect(tags[0].find('b').exists()).toBe(true)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([
      { key: 'country', operator: '=', value: 'tw' },
      { key: 'age', operator: '>', value: '30' }
    ])
    wrapper.unmount()
  })
})

describe('左右鍵在 tag 的值之間移動（位置由編輯中的 tag 推出）', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="name">
      <v-tag-option title>Name</v-tag-option>
      <v-tag-option value="amy">Amy</v-tag-option>
    </v-tag-dropdown>
  `
  const MODEL = [
    { key: 'country', operator: '=', value: 'tw' },
    { key: 'country', operator: '=', value: 'jp' },
    { key: 'name', operator: '=', value: 'amy' }
  ]
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const editing = () => {
    const value = ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value.editing')
    return value.exists() ? value.text().trim() : null
  }
  const lastSelectingTag = () => {
    const events = ms.app.emitted('selecting-tag')
    return events ? events[events.length - 1][0] : undefined
  }

  it.each([true, false])(
    'merge=%s：← 從最後一個往前、到頭回主輸入框；→ 從主輸入框到第一個',
    async (merge) => {
      ms = mountMultiselect(SLOT, { merge }, { model: MODEL })
      await ms.focus()

      const steps: (string | null)[] = []
      for (const key of [
        'ArrowLeft',
        'ArrowLeft',
        'ArrowLeft',
        'ArrowLeft',
        'ArrowRight',
        'ArrowRight'
      ]) {
        await ms.press(key)
        steps.push(editing())
      }
      expect(steps).toEqual(['Amy', 'Japan', 'Taiwan', null, 'Taiwan', 'Japan'])

      // 從最後一個值往右：回到主輸入框、結束編輯
      await ms.press('ArrowRight')
      await ms.press('ArrowRight')
      expect(editing()).toBe(null)
      const statuses = ms.app.emitted('status')!
      expect(statuses[statuses.length - 1][0]).not.toContain('editing')
    }
  )

  it('滑鼠點了某個值之後，← 從那個值往前移', async () => {
    ms = mountMultiselect(SLOT, { merge: true }, { model: MODEL })
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[2].trigger('click')
    await flushPromises()
    expect(editing()).toBe('Amy')

    await ms.press('ArrowLeft')
    expect(editing()).toBe('Japan')
  })

  it('滑鼠與鍵盤進入編輯時，暫存的 tag 相同（merge 時也一樣）', async () => {
    ms = mountMultiselect(SLOT, { merge: true }, { model: MODEL })
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await flushPromises()
    const byClick = lastSelectingTag()

    await ms.press('ArrowRight')
    await ms.press('ArrowLeft')
    expect(editing()).toBe('Japan')
    expect(lastSelectingTag()).toEqual(byClick)
    expect(byClick).toEqual({ key: 'country', operator: '=', value: 'jp' })
  })
})

describe('主輸入框不能打字時是 readonly，沒有字數上限', () => {
  const SLOT = `
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="age" custom :operators="['>', '<']">
      <v-tag-option title>Age</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const readonly = () => ms.input.element.readOnly

  it('依流程切換：選 key 可打字；非 custom 且不能搜尋時唯讀；選運算子時唯讀；custom 選完運算子可打字', async () => {
    ms = mountMultiselect(SLOT, { searchable: false })
    await ms.focus()
    expect(ms.input.attributes('maxlength')).toBeUndefined()
    expect(readonly()).toBe(false)

    await ms.clickOption('Country')
    expect(readonly()).toBe(true)
    await ms.press('Backspace')
    expect(readonly()).toBe(false)

    await ms.clickOption('Age')
    expect(readonly()).toBe(true)
    await ms.clickOperator('>')
    expect(readonly()).toBe(false)
  })

  it('停用時唯讀', async () => {
    ms = mountMultiselect(SLOT, { disabled: true })
    await flushPromises()
    expect(readonly()).toBe(true)
  })

  it('超過 99 字照樣建立 tag', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    const long = 'x'.repeat(150)
    await ms.type(long)
    await ms.press('Enter')
    expect(ms.model).toEqual([{ key: null, operator: '=', value: long, custom: true }])
  })
})

describe('debugLog 的 log() 參數位置固定', () => {
  afterEach(() => vi.restoreAllMocks())

  it('訊息剛好是類型名稱（error）時照樣當訊息，類型用預設的 info', async () => {
    const { default: useLog } = await import('@/composables/useLog')
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {})
    const { log } = useLog({ debugLog: true } as AppProps)

    log('validate', 'error')
    log('validate', 'bad input', 'error')

    const [first, second] = consoleLog.mock.calls.map((call) => String(call[0]))
    expect(first).toContain(' validate() ')
    expect(first).toMatch(/ info %c error$/)
    expect(second).toMatch(/ validate\(\) .* error %c bad input$/)
  })

  it('debugLog 關閉時不輸出', async () => {
    const { default: useLog } = await import('@/composables/useLog')
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {})
    useLog({ debugLog: false } as AppProps).log('validate', 'bad input', 'error')
    expect(consoleLog).not.toHaveBeenCalled()
  })
})

describe('一個 dropdown 有上百個 option、上百個 dropdown', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const values = (count: number) => Array.from({ length: count }, (_, i) => `v${i}`)
  const recursiveErrors = (errors: unknown[]) =>
    errors.filter((error) => String(error).includes('Maximum recursive updates'))

  it('data mode 300 個 option：掛載不中斷，搜尋列出全部符合的值', async () => {
    const errors: unknown[] = []
    ms = mountMultiselect(
      '',
      { options: [{ value: 'a', values: [{ title: true, value: 'A' }, ...values(300)] }] },
      { errors }
    )
    await flushPromises()
    await ms.focus()
    await ms.type('v1')

    expect(recursiveErrors(errors)).toEqual([])
    // v1、v10–v19、v100–v199
    const matched = ms.wrapper
      .findAll('.data-option:not(.title)')
      .filter((option) => !option.classes().includes('hidden'))
    expect(matched).toHaveLength(111)
  })

  it('slot 寫法 150 個 option：v-model 一開始給 120 個值，全部顯示', async () => {
    const errors: unknown[] = []
    const slot = `<v-tag-dropdown value="a"><v-tag-option title>A</v-tag-option>${values(150)
      .map((value) => `<v-tag-option value="${value}">${value}</v-tag-option>`)
      .join('')}</v-tag-dropdown>`
    const model = values(120).map((value) => ({ key: 'a', operator: '=', value }))
    ms = mountMultiselect(slot, { merge: false }, { errors, model })
    await flushPromises()

    expect(recursiveErrors(errors)).toEqual([])
    expect(ms.tags()).toHaveLength(120)
    expect(ms.model).toEqual(model)
  })

  it('150 個 dropdown：v-model 每個 key 給一個值，全部顯示', async () => {
    const errors: unknown[] = []
    const options = values(150).map((key) => ({
      value: key,
      values: [{ title: true, value: key.toUpperCase() }, 'x']
    }))
    const model = options.map((dropdown) => ({ key: dropdown.value, operator: '=', value: 'x' }))
    ms = mountMultiselect('', { options }, { errors, model })
    await flushPromises()

    expect(recursiveErrors(errors)).toEqual([])
    expect(ms.tags()).toHaveLength(150)
  })
})

describe('data mode 換掉選項清單（伺服器搜尋）', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    ms?.unmount()
    vi.restoreAllMocks()
  })

  it('留下來的 option 沿用原本的元素，不因位置改變而重新掛載', async () => {
    const props = reactive<Partial<AppProps>>({
      options: [{ value: 'a', values: [{ title: true, value: 'A' }, 'x', 'y', 'z'] }]
    })
    ms = mountMultiselect('', props)
    await flushPromises()
    const optionOf = (value: string) =>
      ms.wrapper.findAll('.data-option').find((option) => option.text() == value)?.element
    const z = optionOf('z')

    props.options = [{ value: 'a', values: [{ title: true, value: 'A' }, 'y', 'z'] }]
    await flushPromises()

    expect(ms.wrapper.findAll('.data-option').map((option) => option.text())).toEqual([
      'A',
      'y',
      'z'
    ])
    expect(optionOf('z')).toBe(z)
  })

  it('清單裡有重複的 value：不出現重複 key 的警告，照樣全部渲染', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    ms = mountMultiselect('', {
      options: [
        { value: 'a', values: [{ title: true, value: 'A' }, 'x', 'x'] },
        { value: 'a', values: [{ title: true, value: 'A2' }, 'y'] }
      ]
    })
    await flushPromises()

    const duplicateKeyWarnings = warn.mock.calls.filter((call) =>
      String(call[0]).includes('Duplicate keys')
    )
    expect(duplicateKeyWarnings).toEqual([])
    expect(ms.wrapper.findAll('.data-option')).toHaveLength(5)
  })
})

describe('按住 tag 的值一陣子才放開', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    vi.useRealTimers()
    ms?.unmount()
  })

  // 按下時主輸入框就失焦（200ms 後判斷焦點還在不在元件內），放開才進入編輯；
  // 進入編輯後 tag 的輸入框要再過一下才拿到焦點。放開的時間剛好落在判斷之前一點點時，編輯不能被結束
  it.each([50, 190, 199, 250])('按住 %ims：照樣進入編輯，焦點移到 tag 的輸入框', async (hold) => {
    ms = mountMultiselect(
      `<v-tag-dropdown value="age" custom>
         <v-tag-option title>Age</v-tag-option>
         <v-tag-option value="18">18</v-tag-option>
       </v-tag-dropdown>`,
      {},
      { model: [{ key: 'age', operator: '=', value: '18' }] }
    )
    await flushPromises()
    await ms.focus()
    // 只假造 setTimeout：flushPromises 依賴 setImmediate，不能一起假造
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    ms.input.element.blur()
    vi.advanceTimersByTime(hold)
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await flushPromises()
    vi.advanceTimersByTime(300)
    await flushPromises()

    const tagInput = ms.wrapper.find('.v-tag__value.editing input')
    expect(tagInput.exists()).toBe(true)
    expect(document.activeElement).toBe(tagInput.element)
  })
})

describe('編輯中選到別的 dropdown 的 option：不改寫編輯中的 tag', () => {
  const SLOT = `
    <v-tag-dropdown value="size">
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="S">S</v-tag-option>
      <v-tag-option value="M">M</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
      <v-tag-option value="jp">Japan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
      <v-tag-option value="red">red</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const startEdit = async (index = 0) => {
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[index].trigger('click')
    await flushPromises()
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(true)
  }

  it('pushTag() 別的 dropdown 的值：結束編輯，另外新增一個 tag', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'size', operator: '=', value: 'M' }] })
    await ms.focus()
    await startEdit()

    expect(await ms.pushTag({ key: 'country', value: 'jp' })).toBe(true)

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.tags()).toEqual(['Size M', 'Country Japan'])
    expect(ms.model).toEqual([
      { key: 'size', operator: '=', value: 'M' },
      { key: 'country', operator: '=', value: 'jp' }
    ])
  })

  it('pushTag() 別的 custom dropdown 對不到 option 的值：不丟例外，另外新增一個 tag', async () => {
    const errors: unknown[] = []
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'size', operator: '=', value: 'M' }], errors })
    await ms.focus()
    await startEdit()

    expect(await ms.pushTag({ key: 'color', value: 'blue' })).toBe(true)

    expect(errors).toEqual([])
    expect(ms.stash()).toBeNull()
    expect(ms.tags()).toEqual(['Size M', 'Color blue'])
    expect(ms.model).toEqual([
      { key: 'size', operator: '=', value: 'M' },
      { key: 'color', operator: '=', value: 'blue', custom: true }
    ])
  })

  it('pushTag() 同一個 dropdown 的值：照樣改寫編輯中的 tag', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'size', operator: '=', value: 'M' }] })
    await ms.focus()
    await startEdit()

    expect(await ms.pushTag({ key: 'size', value: 'S' })).toBe(true)

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.model).toEqual([{ key: 'size', operator: '=', value: 'S' }])
  })

  it('沒綁 v-model：編輯中別的 dropdown 之後才掛載 selected option，另外新增一個 tag', async () => {
    const state = reactive({ isLoaded: false })
    const Harness = {
      components: { vTagsMultiselect, vTagDropdown, vTagOption },
      setup: () => ({ state }),
      template: `
        <v-tags-multiselect>
          ${SLOT}
          <v-tag-dropdown value="lang">
            <v-tag-option title>Lang</v-tag-option>
            <v-tag-option v-if="state.isLoaded" value="zh" selected>Chinese</v-tag-option>
          </v-tag-dropdown>
        </v-tags-multiselect>`
    }
    const wrapper = mount(Harness, { attachTo: document.body })
    try {
      const app = wrapper.findComponent(vTagsMultiselect)
      wrapper.find<HTMLInputElement>('input[type=search]').element.focus()
      await flushPromises()
      await wrapper
        .findAll('.v-option')
        .find((o) => o.text() === 'Size')!
        .trigger('click')
      await wrapper
        .findAll('.v-option')
        .find((o) => o.text() === 'M')!
        .trigger('click')
      await flushPromises()
      await wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
      await flushPromises()
      expect(wrapper.find('.v-tag.editing').exists()).toBe(true)

      state.isLoaded = true
      await flushPromises()

      const emitted = app.emitted('update:modelValue')!
      expect(emitted[emitted.length - 1][0]).toEqual([
        { key: 'size', operator: '=', value: 'M' },
        { key: 'lang', operator: '=', value: 'zh' }
      ])
      expect(wrapper.find('.v-tag.editing').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })
})

describe('載入中時清除鈕不能清空 tag', () => {
  const SLOT = `
    <v-tag-dropdown value="size">
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="M">M</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it.each(['disabled', 'loading', 'dropdownLoading'] as const)(
    '%s：點清除鈕，tag 不變、不送 clear',
    async (lock) => {
      const props = reactive<Partial<AppProps>>({ clearable: true })
      ms = mountMultiselect(SLOT, props, { model: [{ key: 'size', operator: '=', value: 'M' }] })
      await ms.focus()
      props[lock] = true
      await flushPromises()

      await ms.wrapper.find('.v-tags-clear').trigger('click')
      await flushPromises()

      expect(ms.tags()).toEqual(['Size M'])
      expect(ms.model).toEqual([{ key: 'size', operator: '=', value: 'M' }])
      expect(ms.app.emitted('clear')).toBeUndefined()
    }
  )

  it('程式呼叫 clearTags() 不受限制', async () => {
    ms = mountMultiselect(
      SLOT,
      { loading: true },
      { model: [{ key: 'size', operator: '=', value: 'M' }] }
    )
    await flushPromises()
    ;(ms.app.vm as unknown as { clearTags: () => void }).clearTags()
    await flushPromises()
    expect(ms.model).toEqual([])
  })
})

describe('載入中時不能點進 tag 編輯', () => {
  const SLOT = `
    <v-tag-dropdown value="size" custom>
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="S">S</v-tag-option>
    </v-tag-dropdown>
  `
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it.each(['disabled', 'loading', 'dropdownLoading'] as const)(
    '%s：點 tag 的值不進入編輯，v-model 不變',
    async (lock) => {
      const props = reactive<Partial<AppProps>>({})
      ms = mountMultiselect(SLOT, props, { model: [{ key: 'size', operator: '=', value: 'M' }] })
      await flushPromises()
      props[lock] = true
      await flushPromises()

      const value = ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value')
      await value.trigger('click')
      await sleep(50)

      expect(value.classes()).not.toContain('editing')
      expect(value.classes()).not.toContain('pointer')
      expect(ms.model).toEqual([{ key: 'size', operator: '=', value: 'M' }])
    }
  )
})

describe('選取或編輯中被程式鎖定：收尾進行中的狀態', () => {
  const SLOT = `
    <v-tag-dropdown value="size">
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="S">S</v-tag-option>
      <v-tag-option value="M">M</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
    </v-tag-dropdown>
  `
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const editingInput = () =>
    ms.wrapper.find<HTMLInputElement>('.v-tags-multiselect__tags .v-tag__value--input')

  /** 點 custom tag 的值進入編輯，打字但還沒確認 */
  const typeInCustomTag = async (text: string) => {
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await sleep(50)
    editingInput().element.focus()
    await editingInput().setValue(text)
  }

  const blurTagInput = async () => {
    editingInput().element.blur()
    await sleep(100)
    await flushPromises()
  }

  it('停用：編輯 custom 值打到一半，結束編輯；失焦、解除停用後再失焦都不寫回', async () => {
    const props = reactive<Partial<AppProps>>({})
    ms = mountMultiselect(SLOT, props, { model: [{ key: 'color', operator: '=', value: 'red' }] })
    await ms.focus()
    await typeInCustomTag('blue')

    props.disabled = true
    await flushPromises()
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    await blurTagInput()
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red' }])

    props.disabled = false
    await flushPromises()
    editingInput().element.focus()
    await blurTagInput()
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red' }])
    expect(ms.tags()).toEqual(['Color red'])
  })

  it('停用：編輯非 custom 值時，結束編輯、關閉選單', async () => {
    const props = reactive<Partial<AppProps>>({})
    ms = mountMultiselect(SLOT, props, { model: [{ key: 'size', operator: '=', value: 'M' }] })
    await ms.focus()
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await flushPromises()
    expect(ms.input.attributes('aria-expanded')).toBe('true')

    props.disabled = true
    await flushPromises()

    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)
    expect(ms.input.attributes('aria-expanded')).toBe('false')
  })

  it('停用：選了標題、還沒選值時，清掉暫存 tag 與輸入的字', async () => {
    const props = reactive<Partial<AppProps>>({})
    ms = mountMultiselect(SLOT, props)
    await ms.focus()
    await ms.clickOption('Color')
    await ms.type('bl')
    expect(ms.stash()).toBe('Color')

    props.disabled = true
    await flushPromises()

    expect(ms.stash()).toBeNull()
    expect(ms.input.element.value).toBe('')
    expect(ms.tags()).toEqual([])
  })

  it.each(['loading', 'dropdownLoading'] as const)(
    '%s：編輯 custom 值時輸入框唯讀，失焦不寫回',
    async (lock) => {
      const props = reactive<Partial<AppProps>>({})
      ms = mountMultiselect(SLOT, props, {
        model: [{ key: 'color', operator: '=', value: 'red' }]
      })
      await ms.focus()
      await typeInCustomTag('blue')

      props[lock] = true
      await flushPromises()
      expect(editingInput().element.readOnly).toBe(true)

      await blurTagInput()
      expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red' }])
      expect(ms.tags()).toEqual(['Color red'])
    }
  )

  it.each(['loading', 'dropdownLoading'] as const)(
    '%s：選了標題的暫存 tag 保留，結束後接著選值',
    async (lock) => {
      const props = reactive<Partial<AppProps>>({})
      ms = mountMultiselect(SLOT, props)
      await ms.focus()
      await ms.clickOption('Size')

      props[lock] = true
      await flushPromises()
      expect(ms.stash()).toBe('Size')

      props[lock] = false
      await flushPromises()
      await ms.clickOption('S')
      expect(ms.model).toEqual([{ key: 'size', operator: '=', value: 'S' }])
    }
  )
})

describe('custom dropdown 在主輸入框打出既有 option 的值：選取該 option', () => {
  const SLOT = `
    <v-tag-dropdown value="color" custom :operators="['=', '!=']">
      <v-tag-option title>Color</v-tag-option>
      <v-tag-option value="red"><b class="swatch">Red</b></v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const enterValue = async (operator: string, text: string) => {
    await ms.clickOption('Color')
    await ms.clickOperator(operator)
    await ms.type(text)
    await ms.press('Enter')
  }

  it('打 red 按 Enter：tag 顯示 option 的內容，v-model 不是 custom，運算子照選的', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await enterValue('!=', 'red')

    expect(ms.model).toEqual([{ key: 'color', operator: '!=', value: 'red' }])
    expect(
      ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value--content .swatch').exists()
    ).toBe(true)
    expect(ms.stash()).toBeNull()
    expect(ms.input.element.value).toBe('')
  })

  it('對不到 option 的值（只差大小寫也算）照舊是 custom', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await enterValue('=', 'Red')

    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'Red', custom: true }])
    expect(ms.tags()).toEqual(['Color Red'])
  })
})

describe('清單改變後，鍵盤選到的 option 跟著清單', () => {
  const SLOT = `
    <v-tag-dropdown value="size">
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="S">S</v-tag-option>
      <v-tag-option value="M">M</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="country">
      <v-tag-option title>Country</v-tag-option>
      <v-tag-option value="tw">Taiwan</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color">
      <v-tag-option title>Color</v-tag-option>
      <v-tag-option value="red">Red</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const active = () => ms.input.attributes('aria-activedescendant')
  const activeText = () => {
    const id = active()
    return id ? document.getElementById(id)?.textContent?.trim() : undefined
  }
  const visible = () => ms.wrapper.findAll('.v-option:not(.hidden)').map((o) => o.text())

  it('打字把選到的 option 藏起來：取消選取，下一次 ↓ 從清單第一個開始', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.press('ArrowDown')
    expect(activeText()).toBe('Size')

    await ms.type('Co')
    expect(ms.isHidden('Size')).toBe(true)
    expect(active()).toBeUndefined()

    await ms.press('ArrowDown')
    expect(activeText()).toBe(visible()[0])
  })

  it('滑鼠點了標題（清單換成值）：取消選取，下一次 ↓ 從清單第一個開始', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    expect(activeText()).toBe('Country')

    await ms.clickOption('Size')
    expect(active()).toBeUndefined()

    await ms.press('ArrowDown')
    expect(activeText()).toBe(visible()[0])
  })

  it('選到的 option 還顯示著：保留選取，位置跟著清單，Enter 照樣選它', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    await ms.press('ArrowDown')
    expect(activeText()).toBe('Color')

    await ms.type('Co')
    expect(visible()).toEqual(['Country', 'Color'])
    expect(activeText()).toBe('Color')

    // 從 Color 現在的位置（第 2 個）往上，不是從打字前的第 3 個
    await ms.press('ArrowUp')
    expect(activeText()).toBe('Country')
    await ms.press('ArrowDown')
    expect(activeText()).toBe('Color')

    await ms.press('Enter')
    expect(ms.stash()).toBe('Color')
  })
})

describe('keyboard 關閉時，輸入文字按 Enter 照常建立 tag', () => {
  const SLOT = `
    <v-tag-dropdown value="size">
      <v-tag-option title>Size</v-tag-option>
      <v-tag-option value="S">S</v-tag-option>
    </v-tag-dropdown>
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
      <v-tag-option value="red">Red</v-tag-option>
    </v-tag-dropdown>
  `
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('custom dropdown：選了標題後打的值按 Enter 成為 tag；對到 option 時選該 option', async () => {
    ms = mountMultiselect(SLOT, { keyboard: false })
    await ms.focus()
    await ms.clickOption('Color')
    await ms.type('blue')
    await ms.press('Enter')
    await ms.clickOption('Color')
    await ms.type('red')
    await ms.press('Enter')

    expect(ms.model).toEqual([
      { key: 'color', operator: '=', value: 'blue', custom: true },
      { key: 'color', operator: '=', value: 'red' }
    ])
  })

  it('creatable：打的字按 Enter 成為沒有 key 的 tag', async () => {
    ms = mountMultiselect(SLOT, { keyboard: false })
    await ms.focus()
    await ms.type('free')
    await ms.press('Enter')

    expect(ms.model).toEqual([{ key: null, operator: '=', value: 'free', custom: true }])
    expect(ms.input.element.value).toBe('')
  })

  it('其他按鍵照樣不作用：↓ 不選 option、Backspace 不退回、Esc 不清掉進行中的 tag', async () => {
    ms = mountMultiselect(SLOT, { keyboard: false })
    await ms.focus()
    await ms.press('ArrowDown')
    expect(ms.input.attributes('aria-activedescendant')).toBeUndefined()

    await ms.clickOption('Size')
    await ms.press('Backspace')
    expect(ms.stash()).toBe('Size')
    await ms.press('Escape')
    await ms.press('Escape')
    expect(ms.stash()).toBe('Size')

    await ms.clickOption('S')
    await ms.press('Backspace')
    expect(ms.tags()).toEqual(['Size S'])
  })

  it('沒有字時不攔截 Enter（不 preventDefault）', async () => {
    ms = mountMultiselect(SLOT, { keyboard: false })
    await ms.focus()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    ms.input.element.dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(false)
    expect(ms.tags()).toEqual([])
  })
})

describe('keyboard 關閉時，在 tag 裡改 custom 值按 Enter 照常確認', () => {
  const SLOT = `
    <v-tag-dropdown value="color" custom>
      <v-tag-option title>Color</v-tag-option>
      <v-tag-option value="red">Red</v-tag-option>
    </v-tag-dropdown>
  `
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const editTo = async (text: string, key: string) => {
    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').trigger('click')
    await sleep(50)
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
    input.element.focus()
    await input.setValue(text)
    await input.trigger('keydown', { key })
    await input.trigger('keyup', { key })
    await sleep(100)
    await flushPromises()
    return input
  }

  it('Enter 寫回 tag、結束編輯；對到 option 時選該 option', async () => {
    ms = mountMultiselect(
      SLOT,
      { keyboard: false },
      { model: [{ key: 'color', operator: '=', value: 'blue' }] }
    )
    await ms.focus()
    await editTo('green', 'Enter')
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'green', custom: true }])
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(false)

    await editTo('red', 'Enter')
    expect(ms.model).toEqual([{ key: 'color', operator: '=', value: 'red' }])
  })

  it('Esc 照樣不作用：打的字留在輸入框', async () => {
    ms = mountMultiselect(
      SLOT,
      { keyboard: false },
      { model: [{ key: 'color', operator: '=', value: 'blue' }] }
    )
    await ms.focus()
    const input = await editTo('green', 'Escape')

    expect(input.element.value).toBe('green')
    expect(ms.wrapper.find('.v-tag.editing').exists()).toBe(true)
  })
})
