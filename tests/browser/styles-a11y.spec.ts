// 載入 Playwright provider 的型別：cdp() 回傳的 CDPSession 才有 send()
/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest'
import { cdp, page, userEvent } from 'vitest/browser'
import { flushPromises, mount } from '@vue/test-utils'
import { mountMultiselect, type MultiselectDriver } from '../unit/helpers'
import ScopedOption from './fixtures/scoped-option.vue'

// jsdom 不算 CSS（變數、媒體查詢），也沒有無障礙樹。這裡在 Chromium 裡確認

const SLOT = `
  <v-tag-dropdown value="country">
    <v-tag-option title>Country</v-tag-option>
    <v-tag-option value="tw">Taiwan</v-tag-option>
  </v-tag-dropdown>
`
const TW = [{ key: 'country', operator: '=', value: 'tw' }]

describe('CSS 變數與減少動態（真瀏覽器）', () => {
  let ms: MultiselectDriver
  afterEach(async () => {
    ms?.unmount()
    document.body.style.removeProperty('--v-tags-multiselect__tag-background')
    await setReducedMotion(null)
  })

  /** 用 Chrome DevTools Protocol 模擬「減少動態」偏好；null 是還原 */
  const setReducedMotion = (value: 'reduce' | null) =>
    cdp().send('Emulation.setEmulatedMedia', {
      features: value ? [{ name: 'prefers-reduced-motion', value }] : []
    })

  const style = (selector: string) => getComputedStyle(ms.wrapper.find(selector).element)

  it('沒設變數時是預設值；設在祖先元素上就套用', async () => {
    ms = mountMultiselect(SLOT, {}, { model: TW })
    await expect.poll(() => ms.wrapper.findAll('.v-tag').length).toBe(1)
    expect(style('.v-tag').backgroundColor).toBe('rgb(235, 235, 235)')

    document.body.style.setProperty('--v-tags-multiselect__tag-background', 'rgb(1, 2, 3)')
    // tag 的背景色有 0.3s 漸變，等它變完
    await expect.poll(() => style('.v-tag').backgroundColor).toBe('rgb(1, 2, 3)')
  })

  it('tagPosition bottom 才把 tag 放到輸入框下方；使用端的 class 剛好含 v-tag-bottom 不受影響', async () => {
    ms = mountMultiselect(SLOT, { tagPosition: 'bottom' })
    expect(style('.v-tags-multiselect').flexDirection).toBe('column-reverse')
    ms.unmount()

    ms = mountMultiselect(SLOT, { class: 'my-v-tag-bottom-theme' } as object)
    expect(ms.wrapper.find('.v-tags-multiselect').classes()).toContain('my-v-tag-bottom-theme')
    expect(style('.v-tags-multiselect').flexDirection).not.toBe('column-reverse')
  })

  it('減少動態：選單不再有展開動畫', async () => {
    ms = mountMultiselect(SLOT)
    const dropdown = '.v-tags-multiselect__main--dropdowns.transition'
    expect(style(dropdown).transitionDuration).not.toBe('0s')

    await setReducedMotion('reduce')
    expect(style(dropdown).transitionDuration).toBe('0s')
  })

  it('減少動態：loading 圖示放慢，不是停止', async () => {
    ms = mountMultiselect(SLOT, { loading: true })
    const icon = '.v-partial-loading__icon'
    expect(style(icon).animationDuration).toBe('1s')

    await setReducedMotion('reduce')
    expect(style(icon).animationDuration).toBe('6s')
    expect(style(icon).animationName).not.toBe('none')
  })
})

describe('螢幕閱讀器（真瀏覽器）', () => {
  let ms: MultiselectDriver
  afterEach(() => ms?.unmount())

  it('live region 在無障礙樹裡（以 role 找得到），新增 tag 時念出；畫面上看不到', async () => {
    ms = mountMultiselect(SLOT)
    await userEvent.click(ms.input.element)
    await userEvent.click(ms.option('Country').element)
    await userEvent.click(ms.option('Taiwan').element)

    const status = page.getByRole('status')
    await expect.element(status).toHaveTextContent('Added Country Taiwan')
    const box = status.element().getBoundingClientRect()
    expect(box.width).toBeLessThanOrEqual(1)
    expect(box.height).toBeLessThanOrEqual(1)
  })

  it('就地編輯 tag 的輸入框以「Edit＋標題」為名稱', async () => {
    const AGE = `
      <v-tag-dropdown value="age" custom>
        <v-tag-option title>Age</v-tag-option>
      </v-tag-dropdown>
    `
    ms = mountMultiselect(AGE, {}, { model: [{ key: 'age', operator: '=', value: '20' }] })
    await expect.poll(() => ms.wrapper.findAll('.v-tag__value').length).toBe(1)

    await userEvent.click(ms.wrapper.find('.v-tags-multiselect__tags .v-tag__value').element)
    await flushPromises()
    await expect.element(page.getByRole('textbox', { name: 'Edit Age' })).toBeVisible()
  })
})

describe('使用端的 scoped style 套用到 tag（真瀏覽器）', () => {
  let wrapper: ReturnType<typeof mount> | undefined
  afterEach(() => wrapper?.unmount())

  // tag 直接渲染 option 的 slot，元素帶著使用端元件的 scope 屬性；以前複製 HTML 時拿掉了 data-v-*，scoped style 套不到
  it('option 內容的 scoped style 在 tag 上也生效', async () => {
    wrapper = mount(ScopedOption, { attachTo: document.body })
    await userEvent.click(wrapper.find('input').element)
    await userEvent.click(page.getByRole('option', { name: 'Country' }))
    await userEvent.click(page.getByRole('option', { name: 'TW Taiwan' }))
    await flushPromises()

    const flag = wrapper.find('.v-tags-multiselect__tags .flag')
    expect(flag.exists()).toBe(true)
    expect(getComputedStyle(flag.element).color).toBe('rgb(200, 0, 0)')
  })
})
