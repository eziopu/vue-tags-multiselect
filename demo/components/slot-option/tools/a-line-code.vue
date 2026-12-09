<script>
import { em } from '@tools/code-block/code.js'
import { toKebabCase } from '../../../utils.js'

// 段落示範的 <v-tag-option> 寫法；bolders 列出的屬性會出現在程式碼裡並被強調
// （value、title 一律出現，只有列出時才強調；其他屬性加在第一個值「Māre」上，displayAll 加在 dropdown 上）
export default {
  name: 'option-tools-line-code',
  props: {
    isNotTitle: {
      type: Boolean,
      default: () => {
        return false
      }
    },
    bolders: {
      type: Array,
      default: () => {
        return []
      }
    }
  },
  computed: {
    code() {
      const t = (key) => this.$t(`ui.${key}`)
      const has = (name) => this.bolders.includes(name)
      const mark = (name, text = toKebabCase(name)) => (has(name) ? em(text) : text)

      const dropdown = ['value="country"', ...(has('displayAll') ? [em('display-all')] : [])]
      const title = this.isNotTitle ? '' : ` ${mark('title')}`
      const flags = ['selected', 'displayValue', 'disabled', 'divided']
        .filter(has)
        .map((name) => ` ${em(toKebabCase(name))}`)
        .join('')

      return `<v-tags-multiselect v-model="result">
  <v-tag-dropdown ${dropdown.join(' ')}>
    <v-tag-option${title}>
      <i class="fa fa-flag"></i> ${t('general.Country')}
    </v-tag-option>
    <v-tag-option ${mark('value', 'value="Māre"')}${flags}>
      ${t('data.country.Māre')}
    </v-tag-option>
    <v-tag-option ${mark('value', 'value="Eldia"')}>
      ${t('data.country.Eldia')}
    </v-tag-option>
  </v-tag-dropdown>
  ...
</v-tags-multiselect>`
    }
  }
}
</script>

<template>
  <CodeBlock :code="code" />
</template>
