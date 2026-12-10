<script>
const code = `pushTag({ value: 'Eldia' })
// or
pushTag({
  key: 'country',
  value: 'Eldia',
  titleHtml: '<p>Country</p>',
  custom: true
})`

export default {
  name: 'exposes-pushTag-show-codes-main',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock :code="code" lang="javascript" />
</template>
