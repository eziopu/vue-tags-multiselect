<script>
import { shallowRef } from 'vue'

// Shiki 與語法檔約 110 KB（gzip），第一次用到才載入，全站共用一份；載入前先顯示沒上色的純文字
const highlight = shallowRef(null)
let loading = null
const loadHighlighter = () => {
  loading ??= import('./highlighter.js').then((module) => {
    highlight.value = module.highlight
  })
}

export default {
  name: 'CodeBlock'
}
</script>

<script setup>
import { computed } from 'vue'
import { parseMarks } from './code.js'

const props = defineProps({
  /** 程式碼；用 code.js 的 em() 包起來的片段會被強調 */
  code: {
    type: String,
    required: true
  },
  /** vue-html（模板，預設）、html（含 <style>）、javascript、shellscript */
  lang: {
    type: String,
    default: 'vue-html'
  }
})

loadHighlighter()

const parsed = computed(() => parseMarks(props.code))
const html = computed(() => {
  if (!highlight.value) return ''
  const { code, marks } = parsed.value
  try {
    return highlight.value(code, props.lang, marks)
  } catch (error) {
    // 強調範圍有問題時（例如交錯）不要讓整段程式碼消失
    console.warn('[CodeBlock]', error)
    return highlight.value(code, props.lang)
  }
})
</script>

<template>
  <div v-if="html" class="code-block" v-html="html"></div>
  <div v-else class="code-block">
    <pre><code>{{ parsed.code }}</code></pre>
  </div>
</template>

<style lang="scss">
.code-block {
  pre {
    margin: 6px 0 0;
    padding: 16px;
    overflow: auto;
    font-size: 85%;
    color: #abb2bf;
    background-color: #333333;
    border-radius: 3px;
    white-space: pre-wrap;
  }

  .code-block__em {
    font-weight: bolder;
    background-color: #ffffff1f;
    border-radius: 2px;
  }
}
</style>
