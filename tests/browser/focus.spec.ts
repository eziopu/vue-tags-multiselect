import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from '../unit/helpers'

// jsdom 沒有 Tab 的焦點移動，也不會因 Esc 關掉 <dialog>。這裡用真的按鍵在 Chromium 裡確認

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
    <v-tag-option value="jp">Japan</v-tag-option>
  </v-tag-dropdown>
`

describe('焦點與按鍵（真瀏覽器）', () => {
  let ms: MultiselectDriver
  const extra: Element[] = []
  afterEach(() => {
    ms?.unmount()
    extra.splice(0).forEach((el) => el.remove())
  })

  const button = (text: string) => {
    const el = document.createElement('button')
    el.textContent = text
    document.body.append(el)
    extra.push(el)
    return el
  }
  const expanded = () => ms.input.attributes('aria-expanded')

  it('在 <form> 裡：主輸入框與就地編輯 tag 的輸入框按 Enter 都不會送出表單', async () => {
    const form = document.createElement('form')
    let submits = 0
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      submits += 1
    })
    // 有送出鈕時，文字輸入框按 Enter 會隱式送出表單
    const submit = document.createElement('button')
    submit.type = 'submit'
    form.append(submit)
    document.body.append(form)
    extra.push(form)
    const host = document.createElement('div')
    form.prepend(host)
    ms = mountMultiselect(
      `<v-tag-dropdown value="age" custom><v-tag-option title>Age</v-tag-option></v-tag-dropdown>`,
      {},
      { attachTo: host, model: [{ key: 'age', operator: '=', value: '30' }] }
    )
    await flushPromises()

    await userEvent.click(ms.input.element)
    await userEvent.keyboard('free{Enter}')
    await expect.poll(() => ms.tags()).toEqual(['Age 30', 'free'])
    expect(submits).toBe(0)

    await userEvent.click(ms.wrapper.find('.v-tag__value').element)
    const tagInput = () => ms.wrapper.find<HTMLInputElement>('.v-tag__value--input').element
    await expect.poll(() => document.activeElement === tagInput()).toBe(true)
    await userEvent.fill(tagInput(), '31')
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => ms.tags()).toEqual(['Age 31', 'free'])

    expect(submits).toBe(0)
  })

  it('在 <dialog> 裡：Esc 先關選單、再清輸入，沒事可做時才交給 dialog 關掉', async () => {
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    extra.push(dialog)
    dialog.showModal()
    ms = mountMultiselect(SLOT, {}, { attachTo: dialog })

    await userEvent.click(ms.input.element)
    await userEvent.keyboard('co')
    await expect.poll(expanded).toBe('true')
    expect(ms.input.element.value).toBe('co')

    await userEvent.keyboard('{Escape}')
    await expect.poll(expanded).toBe('false')
    expect(ms.input.element.value).toBe('co')
    expect(dialog.open).toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => ms.input.element.value).toBe('')
    expect(dialog.open).toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => dialog.open).toBe(false)
  })

  it('Tab 只停在輸入框：tag、刪除鈕、清除鈕都會跳過', async () => {
    const before = button('before')
    ms = mountMultiselect(
      SLOT,
      { merge: false },
      {
        model: [
          { key: 'country', operator: '=', value: 'tw' },
          { key: 'country', operator: '=', value: 'jp' }
        ]
      }
    )
    const after = button('after')
    await expect.poll(() => ms.wrapper.findAll('.v-tags-multiselect__tags .v-tag').length).toBe(2)

    before.focus()
    await userEvent.tab()
    expect(document.activeElement).toBe(ms.input.element)
    await userEvent.tab()
    expect(document.activeElement).toBe(after)
    await userEvent.tab({ shift: true })
    expect(document.activeElement).toBe(ms.input.element)
  })

  it('點到元件外面：選單關閉', async () => {
    // 放在元件上方：放在下方會被打開的選單蓋住，點不到
    const outside = button('outside')
    ms = mountMultiselect(SLOT)

    await userEvent.click(ms.input.element)
    await expect.poll(expanded).toBe('true')

    await userEvent.click(outside)
    await expect.poll(expanded).toBe('false')
    expect(document.activeElement).toBe(outside)
  })
  // 回歸：用鍵盤選標題時焦點一直在輸入框，「下一次 focus 不重設」的旗標以前會留下來，
  // 吃掉之後使用者點主輸入框的那次重設，編輯就結束不了（滑鼠選的焦點會移動，旗標當下就用掉）
  for (const how of ['keyboard', 'mouse'] as const) {
    it(`${how} 選完 tag、點 tag 進入編輯，再點主輸入框：結束編輯`, async () => {
      ms = mountMultiselect(SLOT, { transition: false })
      await userEvent.click(ms.input.element)
      if (how == 'keyboard') {
        await userEvent.keyboard('{ArrowDown}{Enter}')
        await flushPromises()
        // 選了標題後第一個是 Undo
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
      } else {
        await userEvent.click(ms.option('Country').element)
        await flushPromises()
        await userEvent.click(ms.option('Taiwan').element)
      }
      await flushPromises()
      expect(ms.tags()).toEqual(['Country Taiwan'])

      const editing = () => ms.wrapper.find('.v-tag__value.editing').exists()
      await userEvent.click(ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').element)
      await flushPromises()
      expect(editing()).toBe(true)

      await userEvent.click(ms.input.element)
      await flushPromises()
      expect(editing()).toBe(false)
    })
  }
  // 回歸：鍵盤 Enter 選 option 時設的「下一次 tag 輸入框失焦不寫回」旗標，以前只有編輯中才會被讀掉，
  // 不是編輯時選的會留下來，吃掉之後編輯 custom tag 時失焦的那次寫回，改的值就不見了
  it('鍵盤選過 option 後編輯 custom tag，點外面失焦：改的值有寫回', async () => {
    const AGE_AND_COUNTRY = `
      <v-tag-dropdown value="age" custom>
        <v-tag-option title>Age</v-tag-option>
        <v-tag-option value="18">18</v-tag-option>
      </v-tag-dropdown>
      ${SLOT}`
    ms = mountMultiselect(AGE_AND_COUNTRY, { transition: false })
    const outside = button('outside')

    await userEvent.click(ms.input.element)
    await userEvent.click(ms.option('Age').element)
    await userEvent.keyboard('30{Enter}')
    await flushPromises()

    /** 按下鍵直到鍵盤選到指定的 option，再按 Enter */
    const pick = async (text: string) => {
      for (let i = 0; i < 10; i++) {
        await userEvent.keyboard('{ArrowDown}')
        await flushPromises()
        const id = ms.input.attributes('aria-activedescendant')
        if (id && document.getElementById(id)?.textContent?.trim() == text) {
          await userEvent.keyboard('{Enter}')
          await flushPromises()
          return
        }
      }
      throw new Error(`鍵盤選不到 ${text}`)
    }
    await pick('Country')
    await pick('Taiwan')
    expect(ms.tags()).toEqual(['Age 30', 'Country Taiwan'])

    // 左鍵兩次：先到 Taiwan，再到 Age（custom，焦點進 tag 的輸入框）
    await userEvent.keyboard('{ArrowLeft}')
    await flushPromises()
    await userEvent.keyboard('{ArrowLeft}')
    const tagInput = () => ms.wrapper.find<HTMLInputElement>('.v-tag__value--input').element
    await expect.poll(() => document.activeElement === tagInput()).toBe(true)

    await userEvent.fill(tagInput(), '31')
    await userEvent.click(outside)
    await expect.poll(() => ms.tags()).toEqual(['Age 31', 'Country Taiwan'])
  })
})
