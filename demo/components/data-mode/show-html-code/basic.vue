<script>
const code = '<v-tags-multiselect v-model="result" :options="options" />'

export default {
  name: 'data-mode-show-html-code-basic',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock :code="code" />
</template>
