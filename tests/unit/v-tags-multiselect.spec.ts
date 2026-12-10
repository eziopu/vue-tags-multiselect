import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from './helpers'
import * as lib from '@/index'

const COUNTRY = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw"><b>Taiwan</b></v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
`

describe('匯出', () => {
  it('PascalCase 與 1.x 的 camelCase 名稱指向同一個元件', () => {
    expect(lib.VTagsMultiselect).toBe(lib.vTagsMultiselect)
    expect(lib.VTagDropdown).toBe(lib.vTagDropdown)
    expect(lib.VTagOption).toBe(lib.vTagOption)
    expect(lib.default).toBe(lib.vTagsMultiselect)
  })

  it('app.use() 註冊後，template 用 PascalCase 或 kebab-case 都解析得到', async () => {
    const warnings: string[] = []
    const wrapper = mount(
      {
        template: `<div>
          <VTagsMultiselect class="pascal"><VTagDropdown value="a"><VTagOption title>A</VTagOption></VTagDropdown></VTagsMultiselect>
          <v-tags-multiselect class="kebab"><v-tag-dropdown value="b"><v-tag-option title>B</v-tag-option></v-tag-dropdown></v-tags-multiselect>
        </div>`
      },
      {
        global: {
          plugins: [lib.default],
          config: { warnHandler: (message) => void warnings.push(message) }
        }
      }
    )
    await flushPromises()

    expect(
      wrapper.findAll('.v-tags-multiselect.pascal .v-option.title').map((o) => o.text())
    ).toEqual(['A'])
    expect(
      wrapper.findAll('.v-tags-multiselect.kebab .v-option.title').map((o) => o.text())
    ).toEqual(['B'])
    expect(warnings.filter((message) => message.includes('Failed to resolve component'))).toEqual(
      []
    )
    wrapper.unmount()
  })
})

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
    ms = mountMultiselect('', {
      options: { country: [{ title: true, value: 'Country' }, 'Taiwan'] }
    })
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
    expect(ms.input.element.readOnly).toBe(false)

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
    ms = mountMultiselect(COUNTRY, { searchable: false })
    await ms.focus()
    await ms.clickOption('Country')

    expect(ms.input.element.readOnly).toBe(true)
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

// dropdown／option 改由 SlotHost 渲染（主元件或 dropdown 因自己的狀態重繪時不重跑 slot）後，
// 使用端的資料改變時仍要更新
describe('使用端的資料改變時，選項跟著更新', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const LIST = `
    <v-tag-dropdown v-for="d in state.list" :key="d.key" :value="d.key">
      <v-tag-option title>{{ d.title }}</v-tag-option>
      <v-tag-option v-for="o in d.values" :key="o" :value="o">{{ d.title }} {{ o }}</v-tag-option>
    </v-tag-dropdown>
  `

  it('dropdown 在 v-for 裡、option 引用外層變數：整個換掉清單', async () => {
    const state = reactive({ list: [{ key: 'a', title: 'A', values: ['1'] }] })
    // OR：同一個 key 可以再選
    ms = mountMultiselect(LIST, { conjunction: 'OR' }, { state })
    await ms.focus()
    await ms.clickOption('A')
    await ms.clickOption('A 1')

    state.list = [
      { key: 'a', title: 'A', values: ['1', '2'] },
      { key: 'b', title: 'B', values: ['9'] }
    ]
    await flushPromises()
    await ms.focus()

    await ms.clickOption('A')
    expect(ms.isHidden('A 2')).toBe(false)
    await ms.clickOption('A 2')
    await ms.clickOption('B')
    await ms.clickOption('B 9')
    expect(ms.tags()).toEqual(['A A 1 A 2', 'B B 9'])
  })

  it('原地 push 新的值', async () => {
    const state = reactive({ list: [{ key: 'a', title: 'A', values: ['1'] }] })
    ms = mountMultiselect(LIST, {}, { state })
    await ms.focus()

    state.list[0].values.push('2')
    await flushPromises()
    await ms.clickOption('A')
    await ms.clickOption('A 2')
    expect(ms.tags()).toEqual(['A A 2'])
  })

  it('原地改標題文字：選單與新的 tag 用新文字', async () => {
    const state = reactive({ list: [{ key: 'a', title: 'A', values: ['1'] }] })
    ms = mountMultiselect(LIST, {}, { state })
    await ms.focus()

    state.list[0].title = 'Alpha'
    await flushPromises()
    await ms.clickOption('Alpha')
    await ms.clickOption('Alpha 1')
    expect(ms.tags()).toEqual(['Alpha Alpha 1'])
  })

  it('data mode：換掉 options', async () => {
    const props = reactive({ options: { a: ['1'] } as Record<string, string[]> })
    ms = mountMultiselect('', props)
    await ms.focus()
    props.options = { a: ['1', '2'], b: ['x'] }
    await flushPromises()

    // 簡寫沒有標題 option，值直接列出
    await ms.clickOption('x')
    expect(ms.lastModel()).toEqual([{ key: 'b', operator: '=', value: 'x' }])
  })
})

describe('選單捲動', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    ms?.unmount()
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('listbox 是捲動層，loading 遮罩在它外面（捲動後仍蓋住看得到的範圍）', () => {
    ms = mountMultiselect(COUNTRY, { dropdownLoading: true })
    const listbox = ms.wrapper.find('[role="listbox"]')

    expect(listbox.classes()).toContain('v-tags-multiselect__main--dropdowns__list')
    expect(listbox.find('.v-dropdowns__loading').exists()).toBe(false)
    expect(
      ms.wrapper.find('.v-tags-multiselect__main--dropdowns > .v-dropdowns__loading').exists()
    ).toBe(true)
  })

  it('鍵盤上下選時，把選到的 option 捲進看得到的範圍', async () => {
    // jsdom 沒有 scrollIntoView
    const scrollIntoView = vi.fn()
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: scrollIntoView,
      configurable: true,
      writable: true
    })
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    await ms.press('ArrowDown')

    const activeId = ms.input.attributes('aria-activedescendant')
    expect(activeId).toBeTruthy()
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    const contexts = scrollIntoView.mock.contexts as HTMLElement[]
    expect(contexts[contexts.length - 1].id).toBe(activeId)
  })

  it('選了標題、輸入搜尋字時，捲動位置回到最上面', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()
    const listbox = ms.wrapper.find<HTMLElement>('[role="listbox"]').element

    listbox.scrollTop = 120
    await ms.clickOption('Country')
    expect(listbox.scrollTop).toBe(0)

    listbox.scrollTop = 120
    await ms.type('Ja')
    expect(listbox.scrollTop).toBe(0)
  })
})

describe('沒有 Popover API 時（jsdom、舊瀏覽器）選單留在元件裡', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  // jsdom 的預設樣式會藏起沒打開的 [popover]（裡面也拿不到焦點），卻沒有 showPopover() 能打開
  it('不加 popover 屬性，打開時看得到、option 拿得到焦點', async () => {
    ms = mountMultiselect(COUNTRY)
    await ms.focus()

    const layer = ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns').element
    expect(layer.hasAttribute('popover')).toBe(false)
    expect(layer.style.display).not.toBe('none')
    expect(layer.style.top).toBe('100%')

    const option = ms.option('Country').element as HTMLElement
    option.focus()
    expect(document.activeElement).toBe(option)
  })
})
