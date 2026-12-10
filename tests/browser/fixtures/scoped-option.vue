<template>
  <VTagsMultiselect v-model="model">
    <VTagDropdown value="country">
      <VTagOption title>Country</VTagOption>
      <VTagOption value="tw"><span class="flag">TW</span> Taiwan</VTagOption>
    </VTagDropdown>
  </VTagsMultiselect>
</template>

<script setup lang="ts">
// 使用端的 SFC：option 內容的樣式寫在 scoped style 裡
import { ref } from 'vue'
import {
  vTagsMultiselect as VTagsMultiselect,
  vTagDropdown as VTagDropdown,
  vTagOption as VTagOption
} from '@/index'
import type { TagToken } from '@/types'

const model = ref<TagToken[]>([])
</script>

<style scoped>
.flag {
  color: rgb(200, 0, 0);
}
</style>
