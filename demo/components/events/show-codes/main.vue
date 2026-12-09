<script>
// 每個事件的處理寫法：[事件, 參數, 變數, 運算]
const handlers = [
  ['focus', '', 'focusCount', '++'],
  ['blur', '', 'blurCount', '++'],
  ['clear', '', 'clearCount', '++'],
  ['status', 'array', 'statusArray', ' = '],
  ['input-value', 'string', 'inputValue', ' = '],
  ['visible-change', 'boolean', 'visibleChange', ' = '],
  ['remove-tag', 'tag', 'removeTag', ' = '],
  ['selecting-tag', 'tag', 'selectingTag', ' = ']
]

const code = [
  '<v-tags-multiselect',
  ...handlers.map(
    ([event, param, name, operator]) =>
      `  @${event}="(${param}) => (${name}.value${operator}${param})"`
  ),
  '  v-model="result"',
  '>',
  ' ...'
].join('\n')

export default {
  name: 'events-show-code',
  data() {
    return { code }
  }
}
</script>

<template>
  <CodeBlock :code="code" />
</template>
