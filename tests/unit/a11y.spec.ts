import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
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
        template: `<v-tags-multiselect>${SLOT}</v-tags-multiselect><v-tags-multiselect>${SLOT}</v-tags-multiselect>`,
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
