import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from './helpers'

// tag 直接渲染 option 的 default slot（不是複製 option 的 HTML）：option 裡的元件、事件在 tag 裡照常運作

/** 自己有狀態的元件：tag 裡和選單裡各建立一份 */
const Counter = defineComponent({
  data: () => ({ count: 0 }),
  template: `<button type="button" class="counter" @click="count++">{{ count }}</button>`
})

describe('tag 渲染 option 的內容', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  const COUNTER_SLOT = `
    <v-tag-dropdown value="n">
      <v-tag-option title>Number</v-tag-option>
      <v-tag-option value="one">One <counter /></v-tag-option>
    </v-tag-dropdown>`

  const tagValue = () => ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value')

  it('option 裡的元件在 tag 裡也會建立，兩份各自有狀態', async () => {
    ms = mountMultiselect(COUNTER_SLOT, {}, { components: { Counter } })
    await ms.focus()
    await ms.clickOption('Number')
    await ms.clickOption('One 0')

    const inTag = ms.wrapper.find('.v-tags-multiselect__tags .counter')
    expect(inTag.exists()).toBe(true)
    await inTag.trigger('click')
    await flushPromises()

    expect(inTag.text()).toBe('1')
    expect(ms.wrapper.find('.v-option .counter').text()).toBe('0')
  })

  it('點到 tag 裡的按鈕不進入編輯；點 tag 值的其他地方照常進入編輯', async () => {
    ms = mountMultiselect(COUNTER_SLOT, {}, { components: { Counter } })
    await ms.focus()
    await ms.clickOption('Number')
    await ms.clickOption('One 0')

    await ms.wrapper.find('.v-tags-multiselect__tags .counter').trigger('click')
    await flushPromises()
    expect(tagValue().classes()).not.toContain('editing')

    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value--content').trigger('click')
    await flushPromises()
    expect(tagValue().classes()).toContain('editing')
  })

  it('tag 裡的連結照常運作（點擊不被攔下）', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="doc">
        <v-tag-option title>Doc</v-tag-option>
        <v-tag-option value="spec"><a href="#spec" class="link">Spec</a></v-tag-option>
      </v-tag-dropdown>`)
    await ms.focus()
    await ms.clickOption('Doc')
    await ms.clickOption('Spec')

    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    ms.wrapper.find('.v-tags-multiselect__tags .link').element.dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(false)
    expect(tagValue().classes()).not.toContain('editing')
  })

  it('外部設 v-model 建立的 tag 也渲染 option 的內容（事件有作用）', async () => {
    const state = reactive({ clicks: 0 })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="n">
        <v-tag-option title>Number</v-tag-option>
        <v-tag-option value="one">One <button type="button" class="hit" @click="state.clicks++">+</button></v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state, model: [{ key: 'n', operator: '=', value: 'one' }] }
    )
    await flushPromises()

    await ms.wrapper.find('.v-tags-multiselect__tags .hit').trigger('click')
    expect(state.clicks).toBe(1)
  })

  it('option 卸載後，tag 仍顯示最後的內容', async () => {
    const state = reactive({ show: true })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option v-if="state.show" value="tw"><b>Taiwan</b></v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state }
    )
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    state.show = false
    await flushPromises()

    expect(ms.tags()).toEqual(['Country Taiwan'])
    expect(ms.wrapper.find('.v-tags-multiselect__tags b').exists()).toBe(true)
  })

  it('父層換了一份資料（同 value、不同內容），tag 跟著更新', async () => {
    const state = reactive({ items: [{ value: 'tw', label: 'Taiwan' }] })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>Country</v-tag-option>
        <v-tag-option v-for="item in state.items" :key="item.value" :value="item.value">{{ item.label }}</v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state }
    )
    await ms.focus()
    await ms.clickOption('Country')
    await ms.clickOption('Taiwan')

    state.items = [{ value: 'tw', label: '台灣' }]
    await flushPromises()
    await flushPromises()

    expect(ms.tags()).toEqual(['Country 台灣'])
  })

  it('tag 裡內嵌輸入框的按鍵交給它自己（Backspace 不會刪 tag）', async () => {
    ms = mountMultiselect(`
      <v-tag-dropdown value="note">
        <v-tag-option title>Note</v-tag-option>
        <v-tag-option value="a">A <input class="inner" value="x"></v-tag-option>
      </v-tag-dropdown>`)
    await ms.focus()
    await ms.clickOption('Note')
    await ms.clickOption('A')

    const inner = ms.wrapper.find<HTMLInputElement>('.v-tags-multiselect__tags input.inner')
    inner.element.focus()
    await inner.trigger('keydown', { key: 'Backspace' })
    await flushPromises()

    expect(ms.tags()).toEqual(['Note A'])
  })

  it('標題也渲染標題 option 的內容', async () => {
    const state = reactive({ clicks: 0 })
    ms = mountMultiselect(
      `
      <v-tag-dropdown value="country">
        <v-tag-option title>Country <button type="button" class="info" @click="state.clicks++">?</button></v-tag-option>
        <v-tag-option value="tw">Taiwan</v-tag-option>
      </v-tag-dropdown>`,
      {},
      { state }
    )
    await ms.focus()
    await ms.clickOption('Country ?')
    await ms.clickOption('Taiwan')

    await ms.wrapper.find('.v-tags-multiselect__tags .v-tag__title .info').trigger('click')
    expect(state.clicks).toBe(1)
  })
})
