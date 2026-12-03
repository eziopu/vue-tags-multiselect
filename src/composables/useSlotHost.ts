import { shallowRef, useSlots, onBeforeUpdate } from 'vue'
import type { ShallowRef, Slots } from 'vue'

/** 交給 `<SlotHost>` 的來源：要渲染的 slots，與「slot 被父層換掉」的計數 */
export interface SlotHostSource {
  slots: Slots
  version: Readonly<ShallowRef<number>>
}

/**
 * 讓 default slot 改由 `<SlotHost :host>` 渲染，而不是在本元件的 render 裡：本元件因自己的狀態重繪時
 * 不會重跑 slot，大量 option 才不會每選一個值就全部重新 patch（使用端的 option 內容常引用 v-for 變數，
 * 這種 slot 一重跑就會讓每個 option 都更新）。
 *
 * slot 函式被父層換掉（父層重繪、slot 是動態的）時，在本元件更新前加 1，`<SlotHost>` 跟著重繪；
 * slot 裡讀到的響應式資料由 `<SlotHost>` 的 render 追蹤，改變時它自己重繪。
 */
export default function useSlotHost(): SlotHostSource {
  const slots = useSlots()
  const version = shallowRef(0)
  let renderedSlot = slots.default

  onBeforeUpdate(() => {
    if (slots.default !== renderedSlot) {
      renderedSlot = slots.default
      version.value++
    }
  })

  return { slots, version }
}
