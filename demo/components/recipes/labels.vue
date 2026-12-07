<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'recipes-labels',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { computed, ref } from 'vue'

const i18n = 'ui.page.recipes.labels'

const tags = ref([])

// tags → { env: 'prod', team: 'payments' }. A tag typed into the input has no key: split its text at the first "="
const toLabels = (tags) =>
  Object.fromEntries(
    tags.flatMap(({ key, value }) => {
      if (key != null) return [[key, value]]
      const at = value.indexOf('=')
      return at > 0 ? [[value.slice(0, at), value.slice(at + 1)]] : []
    })
  )

const labels = computed(() => toLabels(tags.value))
const labelText = computed(() =>
  Object.entries(labels.value)
    .map(([key, value]) => `${key}=${value}`)
    .join(',')
)

const scriptCode = `// tags → { env: 'prod', team: 'payments' }. A tag typed into the input has no key: split its text at the first "="
const toLabels = (tags) =>
  Object.fromEntries(
    tags.flatMap(({ key, value }) => {
      if (key != null) return [[key, value]]
      const at = value.indexOf('=')
      return at > 0 ? [[value.slice(0, at), value.slice(at + 1)]] : []
    })
  )`

const templateCode = `<v-tags-multiselect v-model="tags" conjunction="AND" placeholder="key=value">
  <v-tag-dropdown value="env" custom>
    <v-tag-option title>env</v-tag-option>
    <v-tag-option value="prod">prod</v-tag-option>
    <v-tag-option value="staging">staging</v-tag-option>
    <v-tag-option value="dev">dev</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="team" custom>
    <v-tag-option title>team</v-tag-option>
  </v-tag-dropdown>
  <v-tag-dropdown value="tier">
    <v-tag-option title>tier</v-tag-option>
    <v-tag-option value="frontend">frontend</v-tag-option>
    <v-tag-option value="backend">backend</v-tag-option>
  </v-tag-dropdown>
</v-tags-multiselect>`
</script>

<template>
  <div id="recipes-labels" class="demo">
    <ToolTitle>{{ $t(`${i18n}.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3]" :key="index" v-html="$t(`${i18n}.mains.${index}`)"></p>
    </div>
    <div class="demo-component relative">
      <v-tags-multiselect v-if="reloadByI18n" v-model="tags" conjunction="AND" placeholder="key=value">
        <v-tag-dropdown value="env" custom>
          <v-tag-option title>env</v-tag-option>
          <v-tag-option value="prod">prod</v-tag-option>
          <v-tag-option value="staging">staging</v-tag-option>
          <v-tag-option value="dev">dev</v-tag-option>
        </v-tag-dropdown>
        <v-tag-dropdown value="team" custom>
          <v-tag-option title>team</v-tag-option>
        </v-tag-dropdown>
        <v-tag-dropdown value="tier">
          <v-tag-option title>tier</v-tag-option>
          <v-tag-option value="frontend">frontend</v-tag-option>
          <v-tag-option value="backend">backend</v-tag-option>
        </v-tag-dropdown>
      </v-tags-multiselect>
    </div>
    <pre class="recipes-output"><code>{{ labelText || ' ' }}</code></pre>
    <pre class="recipes-output"><code>{{ JSON.stringify(labels) }}</code></pre>
    <pre class="prettyprint lang-js"><code>{{ scriptCode }}</code></pre>
    <pre class="prettyprint lang-html"><code>{{ templateCode }}</code></pre>
  </div>
</template>
