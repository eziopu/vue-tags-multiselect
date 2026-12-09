<script>
const code = `<v-tags-multiselect v-model="result" :options="datas">
</v-tags-multiselect>`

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
