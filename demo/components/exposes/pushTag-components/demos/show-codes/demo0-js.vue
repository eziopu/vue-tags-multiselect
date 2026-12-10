<script>
// 和 ../demo0.vue 的示範一致
const code = `const elVTagsMultiselect = ref(null)

const colorPicker = ref(null)
watch(colorPicker, (value) => {
  elVTagsMultiselect.value.pushTag({
    key: 'color',
    html: \`<span class="color-box" style="background-color: \${value}"></span>\`,
    value: value
  })
})

const datePicker = ref([])
watch(datePicker, (value) => {
  elVTagsMultiselect.value.pushTag({
    key: 'date',
    value: \`\${value[0]} ~ \${value[1]}\`
  })
})`

export default {
  name: 'exposes-pushTag__demo0--show-code-js',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock class="demo0-code" :code="code" lang="javascript" />
</template>

<style scoped lang="scss">
@media (max-width: 414px) {
  .demo0-code :deep(pre) {
    font-size: 12px;
  }
}
</style>
