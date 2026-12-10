<script>
export default {
  name: 'recipes-issue-filter'
}
</script>

<script setup>
// 「API 查詢參數」與「網址同步」共用的工單篩選（和根目錄 README 的範例相同）
const filters = defineModel({ type: Array, default: () => [] })
const i18n = 'ui.page.recipes.fields'
</script>

<template>
  <v-tags-multiselect v-model="filters" :placeholder="$t(`${i18n}.placeholder`)">
    <v-tag-dropdown value="status">
      <v-tag-option title>{{ $t(`${i18n}.status`) }}</v-tag-option>
      <v-tag-option value="open"><span class="recipes-dot recipes-dot--open"></span> {{ $t(`${i18n}.open`) }}</v-tag-option>
      <v-tag-option value="closed"><span class="recipes-dot recipes-dot--closed"></span> {{ $t(`${i18n}.closed`) }}</v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown
      value="priority"
      :operators="[
        { value: '=', label: $t(`${i18n}.is`) },
        { value: '!=', label: $t(`${i18n}.isNot`) }
      ]"
    >
      <v-tag-option title>{{ $t(`${i18n}.priority`) }}</v-tag-option>
      <v-tag-option value="P1">P1</v-tag-option>
      <v-tag-option value="P2">P2</v-tag-option>
      <v-tag-option value="P3">P3</v-tag-option>
    </v-tag-dropdown>

    <v-tag-dropdown value="assignee" custom>
      <v-tag-option title>{{ $t(`${i18n}.assignee`) }}</v-tag-option>
      <v-tag-option value="alice">Alice</v-tag-option>
      <v-tag-option value="bob">Bob</v-tag-option>
    </v-tag-dropdown>
  </v-tags-multiselect>
</template>
