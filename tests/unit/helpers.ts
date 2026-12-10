import { defineComponent, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import type { Component } from 'vue'
import { vTagsMultiselect, vTagDropdown, vTagOption } from '@/index'
import type { AppProps, ModelValue, PushTagInput } from '@/types'

/**
 * 以 template 字串組出 <v-tags-multiselect> 的 default slot（dropdown／option），掛到 document.body。
 * 掛到 body 才有真實的 focus／document.activeElement，主元件的 blur 判斷依賴它們。
 * `state` 傳入 reactive 物件時，slot 可用 `state.xxx` 讀取，測試改它就能模擬選項之後才載入。
 * `errors` 傳入陣列時，Vue 攔到的錯誤（watcher、生命週期等）會放進去，用來確認沒有丟例外。
 * `attachTo` 指定掛載的位置（預設 document.body），例如放進 `<dialog>` 測 Esc。
 * `components` 讓 slot 裡能用自訂元件（例如放進 option 的元件）。
 */
export function mountMultiselect(
  slot: string,
  props: Partial<AppProps> = {},
  options: {
    model?: ModelValue
    state?: Record<string, unknown>
    errors?: unknown[]
    attachTo?: Element
    components?: Record<string, Component>
  } = {}
) {
  const Harness = defineComponent({
    components: { vTagsMultiselect, vTagDropdown, vTagOption, ...options.components },
    setup() {
      return {
        model: ref<ModelValue | undefined>(options.model),
        appProps: props,
        state: options.state ?? {}
      }
    },
    template: `<v-tags-multiselect v-bind="appProps" v-model="model">${slot}</v-tags-multiselect>`
  })

  const errors = options.errors
  const wrapper = mount(Harness, {
    attachTo: options.attachTo ?? document.body,
    global: errors ? { config: { errorHandler: (err) => void errors.push(err) } } : {}
  })
  return new MultiselectDriver(wrapper)
}

/** 包裝常用操作，讓測試讀起來像使用者步驟 */
export class MultiselectDriver {
  constructor(readonly wrapper: VueWrapper) {}

  get app() {
    return this.wrapper.findComponent(vTagsMultiselect)
  }

  get input(): DOMWrapper<HTMLInputElement> {
    return this.wrapper.find<HTMLInputElement>('.v-tags-multiselect input[type=search]')
  }

  async focus() {
    this.input.element.focus()
    await flushPromises()
  }

  /** 依文字找 option（含 hidden），找不到直接丟錯，避免測試靜默通過 */
  option(text: string) {
    const found = this.wrapper.findAll('.v-option').find((o) => o.text() === text)
    if (!found) throw new Error(`找不到文字為「${text}」的 option`)
    return found
  }

  async clickOption(text: string) {
    await this.option(text).trigger('click')
    await flushPromises()
  }

  /** 系統選單目前列出的運算子 */
  operatorOptions() {
    return this.wrapper.findAll('.v-option.operator').map((o) => o.text())
  }

  async clickOperator(text: string) {
    const found = this.wrapper.findAll('.v-option.operator').find((o) => o.text() === text)
    if (!found) throw new Error(`找不到運算子「${text}」`)
    await found.trigger('click')
    await flushPromises()
  }

  /** 點系統 option（Undo／OR）：點整個 .v-option（含 padding），和運算子一樣 */
  async clickSystemOption(kind: 'undo' | 'conjunction') {
    await this.wrapper.find(`.v-option.${kind}`).trigger('click')
    await flushPromises()
  }

  /** 呼叫主元件 expose 的 pushTag()，回傳它的結果（tag 有沒有新增或改變） */
  async pushTag(tag: PushTagInput): Promise<boolean> {
    const result = (this.app.vm as unknown as { pushTag: (tag: PushTagInput) => boolean }).pushTag(
      tag
    )
    await flushPromises()
    return result
  }

  async press(key: string) {
    await this.wrapper.find('.v-tags-multiselect').trigger('keydown', { key })
    await flushPromises()
  }

  async type(text: string) {
    await this.input.setValue(text)
    await flushPromises()
  }

  /** 已完成的 tag（不含暫存中的 stash tag），格式為「標題 [運算子] 值1 值2」 */
  tags() {
    return this.wrapper.findAll('.v-tags-multiselect__tags .v-tag').map((t) =>
      [t.find('.v-tag__title'), t.find('.v-tag__operator'), ...t.findAll('.v-tag__value--content')]
        .filter((part) => part.exists())
        .map((part) => part.text().trim())
        .join(' ')
    )
  }

  /** 目前暫存中（已選標題、尚未選值）的 tag 文字 */
  stash() {
    const el = this.wrapper.find('.v-tags-multiselect__main--stashTag')
    return el.exists() ? el.text().trim() : null
  }

  /** 父層目前持有的 v-model 值 */
  get model(): ModelValue | undefined {
    return (this.wrapper.vm as unknown as { model: ModelValue | undefined }).model
  }

  /** 模擬父層從外部改 v-model */
  async setModel(value: ModelValue) {
    ;(this.wrapper.vm as unknown as { model: ModelValue | undefined }).model = value
    await flushPromises()
  }

  lastModel() {
    const emitted = this.app.emitted('update:modelValue')
    return emitted ? emitted[emitted.length - 1][0] : undefined
  }

  isHidden(text: string) {
    return this.option(text).classes().includes('hidden')
  }

  unmount() {
    this.wrapper.unmount()
  }
}
