<script>
export default {
  name: 'play-code-html-main'
}
</script>
<script setup>
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'

import { appAttributes, appSlots, openTag } from '@tools/show-html-code/code.js'
import { indent } from '@tools/code-block/code.js'
import { ATTRIBUTE_CONVERT_TO_SIMPLE, DETAIL_CONVERT_TO_SIMPLE } from '@models/attributes/tools.js'

const attributes = inject('attributes')
const slots = inject('slots')

const { t } = useI18n()

// 遊樂場的模板（main.vue）；屬性與 slot 跟著控制項變，dropdown 是固定的示範內容
const code = computed(() => {
  const open = openTag(appAttributes(ATTRIBUTE_CONVERT_TO_SIMPLE(attributes)), [
    'ref="VTagsMultiselect"',
    'v-model="result"'
  ])
  const slotBlocks = appSlots(DETAIL_CONVERT_TO_SIMPLE(slots)).map((block) => indent(block))

  const dropdowns = `<v-tag-dropdown value="country" display-all>
  <v-tag-option title>
    <i class="fa fa-flag"></i> ${t('ui.general.Country')}
  </v-tag-option>
  <v-tag-option value="Māre">${t('ui.data.country.Māre')}</v-tag-option>
  <v-tag-option value="Eldia">${t('ui.data.country.Eldia')}</v-tag-option>
</v-tag-dropdown>
<v-tag-dropdown value="name">
  <v-tag-option title divided>
    <i class="fa fa-user"></i> ${t('ui.general.Name')} <small>(loading)</small>
  </v-tag-option>
  <v-tag-option value="Grisha Yeager">${t('ui.data.name.Grisha Yeager')}</v-tag-option>
  <v-tag-option value="Eren Yeager">${t('ui.data.name.Eren Yeager')}</v-tag-option>
  <v-tag-option value="Armin Arlert">${t('ui.data.name.Armin Arlert')}</v-tag-option>
  <!-- vuejs -->
  <v-tag-option
    v-for="(data, index) in otherData"
    :key="\`data\${index}\`"
    :value="data"
  >
    {{ data }}
  </v-tag-option>
</v-tag-dropdown>
<v-tag-dropdown value="height" display-all>
  <v-tag-option title>
    <i class="fa fa-user"></i> ${t('ui.general.Height(m)')}
  </v-tag-option>
  <v-tag-option>
    <input
      type="number"
      name="height1"
      min="1"
      :max="height2 || 60"
      style="width: 5em"
      :placeholder="\`0 ~ \${height2 || 60}\`"
      v-model="height1"
      ref="inputHeight1"
      @keydown.enter="() => { $refs.inputHeight2.focus(); }"
    />
    <span> ~ </span>
    <input
      type="number"
      name="height2"
      :min="height1 || 0"
      max="60"
      style="width: 5em"
      :placeholder="\`\${height1 || 0} ~ 60\`"
      v-model="height2"
      ref="inputHeight2"
      @keydown.enter="() => { $refs.VTagsMultiselect.pushTag(
        {key: "height", value: \`\${height1} ~ \${height2}\`}
      ); }"
    />
  </v-tag-option>
</v-tag-dropdown>
<v-tag-dropdown value="remark" display-all>
  <v-tag-option title>
    <i class="fa fa-sticky-note"></i> ${t('ui.general.Remark')}
  </v-tag-option>
  <v-tag-option value="yes">
    <i class="fa fa-check"></i>
  </v-tag-option>
  <v-tag-option value="no">
    <i class="fa fa-close"></i>
  </v-tag-option>
</v-tag-dropdown>`

  const body = slotBlocks.length ? [slotBlocks.join('\n'), '', indent(dropdowns)] : [indent(dropdowns)]
  return [open, ...body, '</v-tags-multiselect>'].join('\n')
})
</script>

<template>
  <CodeBlock :code="code" />
</template>
