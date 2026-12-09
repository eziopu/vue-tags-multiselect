import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { flushPromises } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from '../unit/helpers'

// jsdom 沒有版面：量不到高度、不會捲動。這裡在 Chromium 裡確認選單的高度上限、捲動，以及 top layer 裡的位置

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

  const list = () =>
    ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns__list').element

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

const AGE = `
  <v-tag-dropdown value="age" custom>
    <v-tag-option title>Age</v-tag-option>
    <v-tag-option value="18">18</v-tag-option>
    <v-tag-option value="30">30</v-tag-option>
    <v-tag-option value="60">60</v-tag-option>
  </v-tag-dropdown>
`

// 支援 Popover API 時選單進 top layer：Chromium 走 CSS anchor positioning（anchor）；
// 沒有 anchor positioning 的瀏覽器（Firefox）由 JS 算座標（fixed），這裡把 CSS.supports 換掉來模擬
describe.each(['anchor', 'fixed'] as const)('選單在 top layer（%s）', (mode) => {
  let ms: MultiselectDriver
  const extra: Element[] = []

  beforeEach(() => {
    if (mode == 'fixed') {
      vi.spyOn(CSS, 'supports').mockReturnValue(false)
    }
  })
  afterEach(() => {
    ms?.unmount()
    extra.splice(0).forEach((el) => el.remove())
    document.documentElement.removeAttribute('dir')
    vi.restoreAllMocks()
  })

  /** 放進一個自訂樣式的外框再掛載 */
  const mountIn = (slot: string, style: string) => {
    const host = document.createElement('div')
    host.setAttribute('style', style)
    document.body.append(host)
    extra.push(host)
    ms = mountMultiselect(slot, { transition: false }, { attachTo: host })
    return host
  }

  const layer = () => ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--dropdowns').element
  const controls = () => ms.wrapper.find<HTMLElement>('.v-tags-multiselect__main--controls').element

  const open = async () => {
    await userEvent.click(ms.input.element)
    await flushPromises()
    await expect.poll(() => layer().matches(':popover-open')).toBe(true)
  }

  it('進 top layer；anchor 模式才有 anchored class', async () => {
    mountIn(SHORT, 'width: 400px')
    await open()

    expect(getComputedStyle(layer()).position).toBe('fixed')
    expect(layer().classList.contains('anchored')).toBe(mode == 'anchor')
  })

  it('左到右：接在輸入框下方、靠左；寬度上限是輸入框那一列', async () => {
    mountIn(SHORT, 'width: 400px')
    await open()

    await expect
      .poll(() =>
        Math.abs(layer().getBoundingClientRect().top - controls().getBoundingClientRect().bottom)
      )
      .toBeLessThanOrEqual(1)
    const box = layer().getBoundingClientRect()
    const anchor = controls().getBoundingClientRect()
    // 選單比外框窄，靠左或靠右才分得出來
    expect(box.width).toBeLessThan(anchor.width - 20)
    expect(Math.abs(box.left - anchor.left)).toBeLessThanOrEqual(1)
    expect(parseFloat(getComputedStyle(layer()).maxWidth)).toBeCloseTo(anchor.width, 0)
  })

  it('dir="rtl"：靠右', async () => {
    document.documentElement.dir = 'rtl'
    mountIn(SHORT, 'width: 400px')
    await open()

    await expect
      .poll(() =>
        Math.abs(layer().getBoundingClientRect().right - controls().getBoundingClientRect().right)
      )
      .toBeLessThanOrEqual(1)
  })

  it('瀏覽器 [popover] 的 padding 歸零，使用端替選單設的 padding 仍然生效', async () => {
    mountIn(SHORT, 'width: 400px')
    await open()
    expect(getComputedStyle(layer()).padding).toBe('0px')

    const style = document.createElement('style')
    style.textContent = '.theme .v-tags-multiselect__main--dropdowns { padding: 8px 0 }'
    document.head.append(style)
    extra.push(style)
    extra[0].classList.add('theme')
    expect(getComputedStyle(layer()).padding).toBe('8px 0px')
  })

  it('祖先是 overflow: hidden 也不會被裁切', async () => {
    const titles = ['A', 'B', 'C', 'D', 'E']
      .map(
        (t) =>
          `<v-tag-dropdown value="${t}"><v-tag-option title>Title ${t}</v-tag-option><v-tag-option value="1">1</v-tag-option></v-tag-dropdown>`
      )
      .join('')
    const host = mountIn(titles, 'width: 400px; height: 40px; overflow: hidden')
    await open()

    // 最後一個 option 在外框（高 40px）的範圍外，仍然看得到、點得到
    const last = ms.option('Title E').element
    const option = last.getBoundingClientRect()
    expect(option.top).toBeGreaterThan(host.getBoundingClientRect().bottom)
    const hit = document.elementFromPoint(
      option.left + option.width / 2,
      option.top + option.height / 2
    )
    expect(last.contains(hit)).toBe(true)
  })

  it('下方放不下時翻到輸入框上方', async () => {
    mountIn(MANY, 'position: fixed; bottom: 4px; left: 4px; width: 400px')
    await open()

    await expect
      .poll(() => layer().getBoundingClientRect().bottom - controls().getBoundingClientRect().top)
      .toBeLessThanOrEqual(1)
    expect(layer().getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  })

  it('就地編輯 tag 時接在那個值的下方', async () => {
    mountIn(AGE, 'width: 400px; margin-inline-start: 30px')
    await open()
    await userEvent.click(ms.option('Age').element)
    await userEvent.click(ms.option('18').element)
    await userEvent.click(ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').element)
    await flushPromises()

    const value = () =>
      ms.wrapper.find<HTMLElement>('.v-tag__value.editing').element.getBoundingClientRect()
    await expect
      .poll(() => Math.abs(layer().getBoundingClientRect().top - value().bottom))
      .toBeLessThanOrEqual(1)
    expect(Math.abs(layer().getBoundingClientRect().left - value().left)).toBeLessThanOrEqual(1)
  })

  it('捲動容器捲動時跟著輸入框移動', async () => {
    const host = document.createElement('div')
    host.setAttribute('style', 'height: 200px; overflow: auto')
    const inner = document.createElement('div')
    inner.setAttribute('style', 'width: 400px; padding: 60px 0 600px')
    host.append(inner)
    document.body.append(host)
    extra.push(host)
    ms = mountMultiselect(SHORT, { transition: false }, { attachTo: inner })
    await open()

    host.scrollTop = 40
    await expect
      .poll(() =>
        Math.abs(layer().getBoundingClientRect().top - controls().getBoundingClientRect().bottom)
      )
      .toBeLessThanOrEqual(1)
    expect(controls().getBoundingClientRect().top).toBeLessThan(60)
  })

  it('transition 開著：捲動後兩個畫格內就跟上（位置不做動畫，只有展開收合的 transform 有）', async () => {
    const host = document.createElement('div')
    host.setAttribute('style', 'height: 200px; overflow: auto')
    const inner = document.createElement('div')
    inner.setAttribute('style', 'width: 400px; padding: 60px 0 600px')
    host.append(inner)
    document.body.append(host)
    extra.push(host)
    ms = mountMultiselect(SHORT, { transition: true }, { attachTo: inner })
    await open()
    expect(getComputedStyle(layer()).transitionProperty).toBe('transform')
    // 等展開的動畫結束
    await expect.poll(() => getComputedStyle(layer()).transform).toBe('none')

    host.scrollTop = 40
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    expect(
      Math.abs(layer().getBoundingClientRect().top - controls().getBoundingClientRect().bottom)
    ).toBeLessThanOrEqual(1)
  })
})
