import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { vTagsMultiselect, vTagDropdown, vTagOption } from '@/index'
import { mountMultiselect, type MultiselectDriver } from './helpers'

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw"><b>Taiwan</b> &amp; islands</v-tag-option>
  </v-tag-dropdown>
`

describe('無障礙：combobox／listbox', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('輸入框是 combobox，指向 listbox；開關選單時更新 aria-expanded', async () => {
    ms = mountMultiselect(SLOT)
    const listbox = ms.wrapper.find('[role="listbox"]')

    expect(ms.input.attributes('role')).toBe('combobox')
    expect(ms.input.attributes('aria-controls')).toBe(listbox.attributes('id'))
    expect(ms.input.attributes('aria-expanded')).toBe('false')
    expect(listbox.attributes('aria-label')).toBe('Options')

    await ms.focus()
    expect(ms.input.attributes('aria-expanded')).toBe('true')
  })

  it('option 是 role="option"、dropdown 不另成一層', async () => {
    ms = mountMultiselect(SLOT)

    expect(ms.option('Country').attributes('role')).toBe('option')
    expect(ms.wrapper.find('.v-dropdown:not(.data-dropdown)').attributes('role')).toBe('none')
  })

  it('鍵盤選到的 option 以 aria-activedescendant 指出，並標 aria-selected', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    expect(ms.input.attributes('aria-activedescendant')).toBeUndefined()

    await ms.press('ArrowDown')
    const option = ms.option('Country')
    expect(option.attributes('id')).toBeTruthy()
    expect(ms.input.attributes('aria-activedescendant')).toBe(option.attributes('id'))
    expect(option.attributes('aria-selected')).toBe('true')
    expect(ms.option('Taiwan & islands').attributes('aria-selected')).toBe('false')
  })

  it('同一個 app 裡的多個元件，listbox 與 option 的 id 不重複', async () => {
    const wrapper = mount(
      defineComponent({
        components: { vTagsMultiselect, vTagDropdown, vTagOption },
        template: `<v-tags-multiselect>${SLOT}</v-tags-multiselect><v-tags-multiselect>${SLOT}</v-tags-multiselect>`
      }),
      { attachTo: document.body }
    )
    const ids = wrapper.findAll('[id]').map((el) => el.attributes('id'))

    expect(ids.length).toBeGreaterThan(2)
    expect(new Set(ids).size).toBe(ids.length)
    wrapper.unmount()
  })

  it('輸入框一律有名稱（預設 Search），ariaLabels 可改', async () => {
    const plain = mountMultiselect(SLOT)
    expect(plain.input.attributes('aria-label')).toBe('Search')
    plain.unmount()

    ms = mountMultiselect(SLOT, { ariaLabels: { input: '篩選', listbox: '選項' } })
    expect(ms.input.attributes('aria-label')).toBe('篩選')
    expect(ms.wrapper.find('[role="listbox"]').attributes('aria-label')).toBe('選項')
  })
})

describe('無障礙：Tab 順序與刪除鈕', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('只有輸入框在 Tab 順序（根元素、tag 的值、刪除鈕都不在）', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()

    const tabbable = ms.wrapper
      .findAll('[tabindex]')
      .filter((el) => el.attributes('tabindex') !== '-1')
      .map((el) => el.element)
    expect(tabbable).toEqual([ms.input.element])
  })

  it('刪除鈕是有名稱的 button，名稱含 tag 的文字', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    await ms.focus()

    const button = ms.wrapper.find('.v-tags-multiselect__tags .v-partial__close-icon')
    expect(button.element.tagName).toBe('BUTTON')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('Remove Country Taiwan & islands')
  })

  it('清除鈕也有名稱', async () => {
    ms = mountMultiselect(SLOT, { ariaLabels: { clear: '清除' } })

    expect(ms.wrapper.find('.v-tags-clear').attributes('aria-label')).toBe('清除')
  })
})

describe('無障礙：螢幕閱讀器公告（live region）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const AGE = `
    <v-tag-dropdown value="age" :operators="['=', '>']" custom>
      <v-tag-option title>Age</v-tag-option>
      <v-tag-option value="18">18</v-tag-option>
    </v-tag-dropdown>
  `
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const live = () => ms.wrapper.find('.v-tags-multiselect__live')
  /** 公告延後 ANNOUNCE_DELAY（100ms）才放上去 */
  const announced = async () => {
    await sleep(150)
    await flushPromises()
    return live().text()
  }

  it('元件只有一個 polite 的 live region，一開始是空的', () => {
    ms = mountMultiselect(SLOT)

    expect(ms.wrapper.findAll('[aria-live]')).toHaveLength(1)
    expect(live().attributes('role')).toBe('status')
    expect(live().attributes('aria-live')).toBe('polite')
    expect(live().text()).toBe('')
  })

  it('新增、刪除 tag 時念出 tag 的文字（HTML 轉成純文字）', async () => {
    ms = mountMultiselect(SLOT)
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan & islands')
    expect(await announced()).toBe('Added Country Taiwan & islands')

    await ms.press('Backspace')
    expect(await announced()).toBe('Removed Country Taiwan & islands')
  })

  it('運算子不是預設的「等於」時一起念', async () => {
    ms = mountMultiselect(AGE)
    await ms.focus()
    await ms.clickOption('Age')
    await ms.clickOperator('>')
    await ms.clickOption('18')

    expect(await announced()).toBe('Added Age > 18')
  })

  it('掛載時套用 v-model、沒在操作時外部改值，都不念', async () => {
    ms = mountMultiselect(SLOT, {}, { model: [{ key: 'country', operator: '=', value: 'tw' }] })
    expect(await announced()).toBe('')

    await ms.setModel([])
    expect(await announced()).toBe('')
  })

  it('ariaLabels 可改公告的開頭', async () => {
    ms = mountMultiselect(SLOT, { ariaLabels: { tagAdded: '已新增', tagRemoved: '已刪除' } })
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan & islands')
    expect(await announced()).toBe('已新增 Country Taiwan & islands')
  })

  it('就地編輯的輸入框有名稱（Edit＋標題）；值重複時 aria-invalid、指向提示，並由 live region 念出提示', async () => {
    ms = mountMultiselect(
      AGE,
      { merge: false },
      {
        model: [
          { key: 'age', operator: '=', value: '20' },
          { key: 'age', operator: '=', value: '30' }
        ]
      }
    )
    await ms.focus()
    await ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag__value')[1].trigger('click')
    await sleep(50)
    const input = ms.wrapper.find<HTMLInputElement>('.v-tag.editing .v-tag__value--input')
    input.element.focus()

    expect(input.attributes('aria-label')).toBe('Edit Age')
    expect(input.attributes('aria-invalid')).toBe('false')
    expect(input.attributes('aria-describedby')).toBeUndefined()

    await input.setValue('20')
    await input.trigger('keydown', { key: 'Enter' })
    await input.trigger('keyup', { key: 'Enter' })
    await flushPromises()

    const warning = ms.wrapper.find('.v-tag__value--warning')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBe(warning.attributes('id'))
    expect(await announced()).toBe('Already added')
  })
})
