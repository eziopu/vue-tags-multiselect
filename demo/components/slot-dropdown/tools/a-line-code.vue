<script>
import { em } from '@tools/code-block/code.js'
import { toKebabCase } from '../../../utils.js'

// 段落示範的 <v-tag-dropdown> 寫法；bolders 列出的屬性會出現在程式碼裡並被強調（divided 示範在第二個 dropdown）
export default {
  name: 'dropdown-tools-line-code',
  props: {
    bolders: {
      type: Array,
      default: () => {
        return []
      }
    }
  },
  computed: {
    code() {
      const has = (name) => this.bolders.includes(name)
      const value = has('value') ? em('value="country"') : 'value="country"'
      const flags = ['disabled', 'displayAll', 'hidden', 'custom']
        .filter(has)
        .map((name) => em(toKebabCase(name)))
      const attributes = [value, ...flags]
      // 屬性多的時候一個一行
      const open =
        attributes.length > 3
          ? ['  <v-tag-dropdown', ...attributes.map((item) => `    ${item}`), '  >'].join('\n')
          : `  <v-tag-dropdown ${attributes.join(' ')}>`

      const lines = ['<v-tags-multiselect v-model="result">', open, '    ...', '  </v-tag-dropdown>']
      if (has('divided')) {
        lines.push('', `  <v-tag-dropdown value="name" ${em('divided')}>`, '    ...', '  </v-tag-dropdown>')
      }
      lines.push('</v-tags-multiselect>')
      return lines.join('\n')
    }
  }
}
</script>

<template>
  <CodeBlock :code="code" />
</template>
