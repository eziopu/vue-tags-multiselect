import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import type { OptionContent } from '../../types'

/**
 * 渲染 option 的 default slot（tag 的標題與值用）。獨立成元件：slot 讀到的響應式資料變了（例如切換語系），
 * 只重繪這一塊
 */
export default defineComponent({
  name: 'VTagOptionContent',
  props: {
    content: { type: Object as PropType<OptionContent>, required: true }
  },
  setup(props) {
    return () => props.content.render()
  }
})
