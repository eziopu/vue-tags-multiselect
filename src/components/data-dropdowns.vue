<template>
  <VTagDropdown
    v-for="(dropdown, key) in dropdowns"
    class="data-dropdown"
    :key="`data_${key}_${dropdown.value}`"
    :disabled="dropdown.disabled"
    :divided="dropdown.divided"
    :displayAll="dropdown.displayAll"
    :hidden="dropdown.hidden"
    :custom="dropdown.custom"
    :value="dropdown.value"
    :operators="dropdown.operators"
    :class="dropdown.class"
  >
    <VTagOption
      v-for="(option, value_key) in dropdown.values"
      class="data-option"
      :key="`data_${value_key}_${option.value}`"
      :title="option.title"
      :displayValue="option.displayValue"
      :disabled="option.disabled"
      :divided="option.divided"
      :selected="option.selected"
      :value="option.value"
      :class="option.class"
    >
      <div v-if="option.element != null" v-html="option.element"></div>
      <div v-else>{{ option.value }}</div>
    </VTagOption>
  </VTagDropdown>
</template>

<script setup lang="ts">
// data mode（`options` prop）的 dropdown。獨立成元件：主元件因自己的狀態重繪時，props 沒變就不會更新它，
// 底下的 option 才不會跟著全部重新 patch（option 的內容引用 v-for 變數，一重繪就會更新）
import type { PropType } from 'vue'
import type { ProcessedDropdown } from '../types'
import VTagDropdown from './slots/v-dropdown.vue'
import VTagOption from './slots/v-option.vue'

defineOptions({ name: 'VTagsDataDropdowns' })

defineProps({
  dropdowns: { type: Array as PropType<ProcessedDropdown[]>, required: true },
})
</script>
