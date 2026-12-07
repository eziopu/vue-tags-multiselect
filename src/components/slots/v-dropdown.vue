<template>
  <!-- 在 listbox 裡只是分組用的容器，role="none" 讓 option 直接屬於 listbox -->
  <div
    class="v-dropdown"
    ref="elDropdown"
    role="none"
    :class="{
      'no-title': !hasVNodeTitle,
      'display-all': myDisplayAll,
      disabled: props.disabled,
      divided: props.divided,
      selecting: isSelecting,
      editing: isChildEditing,
      hidden: isHidden,
    }"
  >
    <SlotHost :host="slotHost" />
  </div>
</template>

<script setup lang="ts">
import { vDropdownProps } from './models'
import useDropdown from './composables/useDropdown'
import SlotHost from '../slot-host'
import useSlotHost from '../../composables/useSlotHost'

defineOptions({ name: 'VTagDropdown' })

const props = defineProps(vDropdownProps())

const {
  elDropdown,
  myDisplayAll,
  hasVNodeTitle,
  isHidden,
  isSelecting,
  isChildEditing,
} = useDropdown(props)
// option 由 SlotHost 渲染：dropdown 自己的 class（選取中、隱藏等）改變而重繪時，不會讓所有 option 重新 patch
const slotHost = useSlotHost()
</script>

<style scoped lang="scss">
.v-dropdown {
  &.hidden {
    display: none;
  }
  &.divided {
    border-top: 1px solid var(--v-tags-multiselect__divider-color, var(--v-tags-multiselect__border-color, #22242626));
  }
  &.disabled {
    cursor: not-allowed;
  }
}
</style>
