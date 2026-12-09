<script>
// 每個事件的處理寫法：[事件, 處理式]；ref 在模板裡會自動解開，不用寫 .value
const handlers = [
  ['focus', 'focusCount++'],
  ['blur', 'blurCount++'],
  ['clear', 'clearCount++'],
  ['status', '(statuses) => (statusArray = statuses)'],
  ['input-value', '(text) => (inputValue = text)'],
  ['visible-change', '(visible) => (visibleChange = visible)'],
  ['remove-tag', '(tag) => (removeTag = tag)'],
  ['selecting-tag', '(tag) => (selectingTag = tag)']
]

const code = [
  '<v-tags-multiselect',
  '  v-model="result"',
  ...handlers.map(([event, handler]) => `  @${event}="${handler}"`),
  '>',
  '  ...',
  '</v-tags-multiselect>'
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
