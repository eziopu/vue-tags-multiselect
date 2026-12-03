import { defineComponent, renderSlot } from 'vue'
import type { PropType } from 'vue'
import type { SlotHostSource } from '../composables/useSlotHost'

/**
 * 渲染 `host` 的 default slot，不產生元素。props 只有一個固定的物件，所以父層因自己的狀態重繪時不會更新它；
 * 見 `useSlotHost`。用 renderSlot：slot 是穩定的（使用端一般寫法）時，裡面的元件以最佳化模式掛載。
 */
export default defineComponent({
  name: 'VTagsSlotHost',
  props: {
    host: { type: Object as PropType<SlotHostSource>, required: true },
  },
  setup(props) {
    return () => {
      void props.host.version.value
      return renderSlot(props.host.slots, 'default')
    }
  },
})
