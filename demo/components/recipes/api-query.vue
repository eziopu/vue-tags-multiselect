<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'recipes-api-query',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { computed, ref } from 'vue'
import IssueFilter from './issue-filter.vue'
import { toQuery } from './query.js'
import queryCode from './query.js?raw'

const i18n = 'ui.page.recipes.apiQuery'

const filters = ref([])

const request = computed(() => {
  const params = new URLSearchParams()
  for (const [name, values] of Object.entries(toQuery(filters.value))) {
    for (const value of values) params.append(name, value)
  }
  return `GET /api/issues?${params}`
})

const requestCode = `const params = new URLSearchParams()
for (const [name, values] of Object.entries(toQuery(filters.value))) {
  for (const value of values) params.append(name, value)
}
fetch(\`/api/issues?\${params}\`)`
</script>

<template>
  <div id="recipes-api-query" class="demo">
    <ToolTitle>{{ $t(`${i18n}.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3]" :key="index" v-html="$t(`${i18n}.mains.${index}`)"></p>
    </div>
    <div class="demo-component relative">
      <IssueFilter v-if="reloadByI18n" v-model="filters" />
    </div>
    <DemoPanel :outputs="[{ label: 'Request', value: request }]">
      <template #code>
        <CodeBlock :code="queryCode" lang="javascript" />
        <CodeBlock :code="requestCode" lang="javascript" />
      </template>
    </DemoPanel>
  </div>
</template>
