<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'recipes-url-sync',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import IssueFilter from './issue-filter.vue'
import { toQuery, fromQuery, isFilterParam } from './query.js'

const i18n = 'ui.page.recipes.urlSync'

const route = useRoute()
const router = useRouter()

// URL → tags: on load, and when the URL changes (a pasted link, back / forward)
const filters = ref(fromQuery(route.query))
watch(
  () => route.query,
  (query) => {
    const tags = fromQuery(query)
    // the URL was just written from these tags: setting them again would loop
    if (JSON.stringify(toQuery(tags)) !== JSON.stringify(toQuery(filters.value))) {
      filters.value = tags
    }
  }
)

// tags → URL; parameters that are not filters (this site's ?framework=) are kept
watch(filters, (tags) => {
  const others = Object.fromEntries(Object.entries(route.query).filter(([name]) => !isFilterParam(name)))
  router.replace({ query: { ...others, ...toQuery(tags) } })
})

const code = `const route = useRoute()
const router = useRouter()

// URL → tags: on load, and when the URL changes (a pasted link, back / forward)
const filters = ref(fromQuery(route.query))
watch(
  () => route.query,
  (query) => {
    const tags = fromQuery(query)
    // the URL was just written from these tags: setting them again would loop
    if (JSON.stringify(toQuery(tags)) !== JSON.stringify(toQuery(filters.value))) {
      filters.value = tags
    }
  }
)

// tags → URL; parameters that are not filters are kept
watch(filters, (tags) => {
  const others = Object.fromEntries(Object.entries(route.query).filter(([name]) => !isFilterParam(name)))
  router.replace({ query: { ...others, ...toQuery(tags) } })
})`
</script>

<template>
  <div id="recipes-url-sync" class="demo">
    <ToolTitle>{{ $t(`${i18n}.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3, 4]" :key="index" v-html="$t(`${i18n}.mains.${index}`)"></p>
    </div>
    <div class="demo-component relative">
      <IssueFilter v-if="reloadByI18n" v-model="filters" />
    </div>
    <DemoPanel :outputs="[{ label: 'URL', value: `#${route.fullPath}` }]">
      <template #code>
        <CodeBlock :code="code" lang="javascript" />
      </template>
    </DemoPanel>
  </div>
</template>
