<script>
import { em } from '@tools/code-block/code.js'

export default {
  name: 'custom-style-show-html-code-hidden',
  computed: {
    code() {
      const t = (key) => this.$t(`ui.${key}`)
      return `<v-tags-multiselect v-model="result">
  <v-tag-dropdown value="country" display-all>
    <v-tag-option title>
      <span ${em('class="v-hidden-in-dropdown"')}>
        <i class="fa fa-flag-o"></i>
      </span>
      <span ${em('class="v-hidden-in-tag"')}>
        <i class="fa fa-flag"></i>
        ${t('general.Country')}
      </span>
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
