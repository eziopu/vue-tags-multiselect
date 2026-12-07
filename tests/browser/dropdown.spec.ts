import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from '../unit/helpers'

// jsdom 沒有版面：量不到高度、不會捲動。這裡在 Chromium 裡確認選單的高度上限、捲動與 RTL 的位置

const MANY = `
  <v-tag-dropdown value="n">
    <v-tag-option title>Number</v-tag-option>
    ${Array.from({ length: 30 }, (_, i) => `<v-tag-option value="${i + 1}">Option ${i + 1}</v-tag-option>`).join('')}
  </v-tag-dropdown>
`
const SHORT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
  </v-tag-dropdown>
`

describe('選單的高度與捲動（真瀏覽器）', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    ms?.unmount()
    document.body.style.removeProperty('--v-tags-multiselect__dropdown-max-height')
  })

  const list = () => ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns__list').element

  /** 打開選單並選標題，列出 30 個值；關掉動畫，量到的才是最終大小 */
  const openValues = async () => {
    ms = mountMultiselect(MANY, { transition: false })
    await userEvent.click(ms.input.element)
    await userEvent.click(ms.option('Number').element)
    await flushPromises()
  }

  it('選單最高 300px，超過就捲動', async () => {
    await openValues()

    expect(getComputedStyle(list()).maxHeight).toBe('300px')
    expect(list().clientHeight).toBeLessThanOrEqual(300)
    expect(list().scrollHeight).toBeGreaterThan(list().clientHeight)
  })

  it('上下鍵選到的 option 會捲進看得到的範圍', async () => {
    await openValues()
    await userEvent.keyboard('{ArrowDown}'.repeat(25))

    const active = () => document.getElementById(ms.input.attributes('aria-activedescendant') ?? '')
    await expect.poll(() => active()?.textContent?.trim()).toMatch(/^Option \d+$/)
    await expect
      .poll(() => {
        const box = list().getBoundingClientRect()
        const option = active()!.getBoundingClientRect()
        return option.top >= box.top - 1 && option.bottom <= box.bottom + 1
      })
      .toBe(true)
    expect(list().scrollTop).toBeGreaterThan(0)
  })

  it('高度上限可用 --v-tags-multiselect__dropdown-max-height 改（設在祖先元素上）', async () => {
    document.body.style.setProperty('--v-tags-multiselect__dropdown-max-height', '120px')
    await openValues()

    expect(getComputedStyle(list()).maxHeight).toBe('120px')
    expect(list().clientHeight).toBeLessThanOrEqual(120)
  })
})

describe('選單的位置：接在輸入框的起點（真瀏覽器）', () => {
  let ms: MultiselectDriver
  afterEach(() => {
    ms?.unmount()
    document.documentElement.removeAttribute('dir')
  })

  /** 選單與它的定位基準（輸入框外框）的位置 */
  const measure = async () => {
    ms = mountMultiselect(SHORT, { transition: false })
    await userEvent.click(ms.input.element)
    await flushPromises()
    const dropdown = ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns').element
    const parent = dropdown.offsetParent!.getBoundingClientRect()
    const box = dropdown.getBoundingClientRect()
    // 選單比外框窄，靠左或靠右才分得出來
    expect(box.width).toBeLessThan(parent.width - 20)
    return { box, parent }
  }

  it('左到右：靠左', async () => {
    const { box, parent } = await measure()
    expect(Math.abs(box.left - parent.left)).toBeLessThanOrEqual(2)
  })

  it('dir="rtl"：靠右', async () => {
    document.documentElement.dir = 'rtl'
    const { box, parent } = await measure()
    expect(Math.abs(box.right - parent.right)).toBeLessThanOrEqual(2)
  })
})
