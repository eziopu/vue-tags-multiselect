<script>
const code = `<style>
  html.dark-theme .v-tags-multiselect {
    --v-tags-multiselect__background: #28282b;
    --v-tags-multiselect__color: #ddd;
    --v-tags-multiselect__dropdown-background: #2d2d30;
    --v-tags-multiselect__option-hover-background: #1e1e1e;
    --v-tags-multiselect__tag-background: #1e1e1e;
    --v-tags-multiselect__tag-title-background: black;
    --v-tags-multiselect__tag-title-color: #999;
  }
</style>`

export default {
  name: 'custom-style-show-html-code-css-variables-style',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock :code="code" lang="html" />
</template>
