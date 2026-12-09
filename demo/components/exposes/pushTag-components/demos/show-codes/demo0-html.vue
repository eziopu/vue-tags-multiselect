<script>
const code = `<v-tags-multiselect
  ref="elVTagsMultiselect"
  v-model="result"
  :conjunction="'AND'"
  :dropdownLoading="demoDropdownLoading"
>
  <v-tag-dropdown value="brand">
    <v-tag-option title>
      <span class="v-hidden-in-tag">Brands</span>
      <span class="v-hidden-in-dropdown">Brand</span>
    </v-tag-option>

    <v-tag-option class="car-brand" v-for="(value, key) in brands"
      :key="key" :value="key">
        <svg class="car-brand__icon">
          <image :xlink:href="value" :src="value" />
        </svg>
        <span class="v-hidden-in-tag">{{ key }}</span>
      </v-tag-option>

      <v-tag-option class="car-next" divided @click="toggleBrands">
        {{ isBrandsNext ? 'prev' : 'next' }}
      </v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown value="color">
      <v-tag-option title> color </v-tag-option>
      <v-tag-option @click="elColorPickerRef.show()">
        <el-color-picker v-model="colorPicker" ref="elColorPickerRef" />
      </v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown value="date">
      <v-tag-option title> date </v-tag-option>
      <v-tag-option @click="elDatePickerRef.focus()">
        <el-date-picker v-model="datePicker" ref="elDatePickerRef" ... />
      </v-tag-option>
    </v-tag-dropdown>
  </v-tags-multiselect>
</v-tags-multiselect>`

export default {
  name: 'exposes-pushTag__demo0--show-code-html',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock class="demo0-code" :code="code" />
</template>

<style scoped lang="scss">
@media (max-width: 414px) {
  .demo0-code :deep(pre) {
    font-size: 12px;
  }
}
</style>
