<script>
import { em } from '@tools/code-block/code.js'

export default {
  name: 'custom-style-show-html-code-v-tag-dropdown__class',
  computed: {
    code() {
      const t = (key) => this.$t(`ui.${key}`)
      return `<v-tags-multiselect v-model="result">
  <v-tag-dropdown value="country" ${em('class="v-red"')} display-all>
    <v-tag-option title>
      <i class="fa fa-flag"></i> ${t('general.Country')}
    </v-tag-option>

    <v-tag-option value="Māre">${t('data.country.Māre')}</v-tag-option>
    <v-tag-option value="Eldia">${t('data.country.Eldia')}</v-tag-option>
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
