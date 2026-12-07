import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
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
})
