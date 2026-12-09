<script>
// 和 ../v-tag-dropdown__class.vue 套用在示範上的樣式一致
const code = `<style>
  .v-dropdown.v-red {
    color: red;
  }
  .v-dropdown.v-red .v-option.title {
    font-weight: bold;
  }
  .v-tag.v-red {
    color: white;
    background: red;
  }
  .v-tag.v-red .v-tag__title {
    font-weight: bold;
    background: #ff6666;
  }

  .v-tags-multiselect__main--dropdowns.stash.v-red .undo {
    color: red;
  }
  .v-tags-multiselect__main--dropdowns.stash.v-red .undo .demo__arrow-left {
    border-color: red;
  }
</style>`

export default {
  name: 'custom-style-show-html-code-v-tag-dropdown__class-style',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock :code="code" lang="html" />
</template>
