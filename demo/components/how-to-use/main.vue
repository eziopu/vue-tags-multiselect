<script>
export default {
  name: 'how-to-use'
}
</script>
<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ShowHtmlCode from '@tools/show-html-code/main.vue'
import { toJs } from '@tools/code-block/code.js'

const { t } = useI18n()

const globalSetupCode = `import 'vue-tags-multiselect/style.css'
import VueTagsMultiselect from 'vue-tags-multiselect'
createApp(App).use(VueTagsMultiselect).mount('#app')`

const componentSetupCode = `import 'vue-tags-multiselect/style.css'
import { VTagsMultiselect, VTagDropdown, VTagOption } from 'vue-tags-multiselect'`

const usageOptions = computed(() => ({
  country: [
    { title: true, html: `<i class="fa fa-flag"></i> ${t('ui.general.Country')}` },
    'Māre',
    'Eldia'
  ]
}))
const usageOptionsCode = computed(() => `const options = ${toJs(usageOptions.value)}`)
</script>

<template>
  <div id="how-to-use" class="demo">
    <div class="description">
      <h3>
        {{ $t(`ui.general.Description`) }}
      </h3>
      <p>{{ $t(`package.main`) }}</p>

      <ul>
        <li v-for="index in [1, 2, 3, 4, 5]" :key="index">
          <p v-html="$t(`package.description.${index}`)"></p>
        </li>
      </ul>
    </div>

    <h3>Install</h3>
    <CodeBlock code="npm install vue-tags-multiselect" lang="shellscript" />

    <h3>Setup</h3>
    <h4>
      <li>{{ $t(`package.setup.global`) }}</li>
    </h4>

    <CodeBlock :code="globalSetupCode" lang="javascript" />

    or
    <h4>
      <li>{{ $t(`package.setup.component`) }}</li>
    </h4>
    <CodeBlock :code="componentSetupCode" lang="javascript" />

    <h3>Usage</h3>
    <ShowHtmlCode
      :dropdown="{
        name: { isDisplayForDemo: false },
        remark: { isDisplayForDemo: false }
      }"
    ></ShowHtmlCode>

    or use data mode

    <CodeBlock :code="usageOptionsCode" lang="javascript" />
    <ShowHtmlCode
      :app="{ options: usageOptions }"
      :dropdown="{
        country: { isDisplayForDemo: false },
        name: { isDisplayForDemo: false },
        remark: { isDisplayForDemo: false }
      }"
    ></ShowHtmlCode>
  </div>
</template>

<style scoped lang="scss">
h3:not(:first-child) {
  margin-top: 1.2rem;
}

.description {
  h3 {
    font-weight: bolder;
  }
  p {
    margin-left: 1rem;
    margin-bottom: 0.6rem;
  }
}
</style>
