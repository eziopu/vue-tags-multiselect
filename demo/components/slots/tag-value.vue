<script>
export default {
  name: 'tag-value'
}
</script>

<script setup>
import { ref } from 'vue'

const demoStatus = ref([])
const model = ref([
  { key: 'color', operator: '=', value: 'tomato' },
  { key: 'color', operator: '=', value: 'royalblue' },
  { key: 'note', operator: '=', value: '<b>not bold</b>' }
])
const code = `<v-tags-multiselect v-model="model" :merge="false" conjunction="OR">
  <v-tag-dropdown value="color" custom>
    <v-tag-option title>Color</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="note" custom>
    <v-tag-option title>Note</v-tag-option>
  </v-tag-dropdown>

  <template #tag-value="{ tag }">
    <!-- other keys render nothing here, so they keep the default content -->
    <span v-if="tag.key === 'color'" class="swatch" :style="{ background: tag.value }"></span>
  </template>
</v-tags-multiselect>`
</script>

<template>
  <div id="tag-value" class="demo" :class="demoStatus">
    <ToolTitle>Tag value</ToolTitle>

    <div class="depiction">
      <span v-html="$t(`attributes.slots.tag-value`)"></span>
      <div class="sub-depiction">
        <p>* {{ $t(`attributes.slots.tag-value__notice`) }}</p>
        <p>* {{ $t(`attributes.slots.tag-value__plain`) }}</p>
      </div>
    </div>

    <div class="flex-between to5-5">
      <CodeBlock class="tag-value__code" :code="code" />

      <div class="demo-app">
        <v-tags-multiselect v-model="model" :merge="false" conjunction="OR" @status="(s) => (demoStatus = s)">
          <v-tag-dropdown value="color" custom>
            <v-tag-option title>Color</v-tag-option>
          </v-tag-dropdown>
          <v-tag-dropdown value="note" custom>
            <v-tag-option title>Note</v-tag-option>
          </v-tag-dropdown>

          <template #tag-value="{ tag }">
            <span
              v-if="tag.key === 'color'"
              class="tag-value__swatch"
              :style="{ background: tag.value }"
              :title="tag.value"
            ></span>
          </template>
        </v-tags-multiselect>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use './assets/stylesheets.scss';

.tag-value__code :deep(pre) {
  margin: 0;
  font-size: 12px;
}

.tag-value__swatch {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  vertical-align: middle;
}
</style>
