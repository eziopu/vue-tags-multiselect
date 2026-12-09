<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'v-model-page',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { ref } from 'vue'

const i18n = 'ui.page.vModel'

const format = (value) => JSON.stringify(value, null, 2)

// == 輸出格式 ==============
const output = ref([])

// == 雙向綁定 ==============
const twoWay = ref([])
const presets = {
  options: [
    { key: 'country', operator: '=', value: 'Eldia' },
    { key: 'name', operator: '=', value: 'Eren Yeager' }
  ],
  custom: [{ key: 'name', operator: '=', value: 'Levi Ackerman' }],
  invalid: [{ key: 'country', operator: '=', value: 'Marley' }],
  clear: []
}
const setTwoWay = (name) => {
  twoWay.value = JSON.parse(JSON.stringify(presets[name]))
}

// == groupByKey ==============
const byOrder = ref([])
const byKey = ref({})
</script>

<template>
  <div id="v-model" class="demo">
    <!-- 輸出格式 -->
    <ToolTitle>{{ $t(`${i18n}.output.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3]" :key="index" v-html="$t(`${i18n}.output.mains.${index}`)"></p>
    </div>
    <div class="demo-component relative">
      <v-tags-multiselect v-if="reloadByI18n" v-model="output" :merge="false">
        <v-tag-dropdown value="country">
          <v-tag-option title><i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}</v-tag-option>
          <v-tag-option value="Māre">{{ $t(`ui.data.country.Māre`) }}</v-tag-option>
          <v-tag-option value="Eldia">{{ $t(`ui.data.country.Eldia`) }}</v-tag-option>
        </v-tag-dropdown>
        <v-tag-dropdown value="name" custom>
          <v-tag-option title><i class="fa fa-user"></i> {{ $t(`ui.general.Name`) }} (custom)</v-tag-option>
          <v-tag-option value="Eren Yeager">{{ $t(`ui.data.name.Eren Yeager`) }}</v-tag-option>
          <v-tag-option value="Armin Arlert">{{ $t(`ui.data.name.Armin Arlert`) }}</v-tag-option>
        </v-tag-dropdown>
      </v-tags-multiselect>
    </div>
    <pre class="v-model-output"><code>{{ format(output) }}</code></pre>

    <!-- 雙向綁定 -->
    <ToolTitle>{{ $t(`${i18n}.twoWay.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-for="index in [1, 2, 3, 4]" :key="index" v-html="$t(`${i18n}.twoWay.mains.${index}`)"></p>
    </div>
    <div class="v-model-buttons">
      <button
        v-for="name in ['options', 'custom', 'invalid', 'clear']"
        :key="name"
        type="button"
        class="small ui button btn btn-secondary btn-sm"
        @click="setTwoWay(name)"
      >
        {{ $t(`${i18n}.twoWay.buttons.${name}`) }}
      </button>
    </div>
    <div class="demo-component relative">
      <v-tags-multiselect v-if="reloadByI18n" v-model="twoWay" :merge="false">
        <v-tag-dropdown value="country">
          <v-tag-option title><i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}</v-tag-option>
          <v-tag-option value="Māre">{{ $t(`ui.data.country.Māre`) }}</v-tag-option>
          <v-tag-option value="Eldia">{{ $t(`ui.data.country.Eldia`) }}</v-tag-option>
        </v-tag-dropdown>
        <v-tag-dropdown value="name" custom>
          <v-tag-option title><i class="fa fa-user"></i> {{ $t(`ui.general.Name`) }} (custom)</v-tag-option>
          <v-tag-option value="Eren Yeager">{{ $t(`ui.data.name.Eren Yeager`) }}</v-tag-option>
          <v-tag-option value="Armin Arlert">{{ $t(`ui.data.name.Armin Arlert`) }}</v-tag-option>
        </v-tag-dropdown>
      </v-tags-multiselect>
    </div>
    <pre class="v-model-output"><code>{{ format(twoWay) }}</code></pre>

    <!-- groupByKey -->
    <ToolTitle>{{ $t(`${i18n}.groupByKey.title`) }}</ToolTitle>
    <div class="depiction">
      <p v-html="$t(`${i18n}.groupByKey.mains.1`)"></p>
      <p class="v-model-notice">* {{ $t(`${i18n}.groupByKey.mains.2`) }}</p>
      <p class="v-model-notice">* {{ $t(`${i18n}.groupByKey.mains.4`) }}</p>
      <p class="v-model-notice" v-html="`* ${$t(`${i18n}.groupByKey.mains.5`)}`"></p>
      <p>{{ $t(`${i18n}.groupByKey.mains.3`) }}</p>
    </div>
    <div class="v-model-compare">
      <div v-for="mode in ['byOrder', 'byKey']" :key="mode">
        <h6>{{ mode == 'byOrder' ? 'default' : ':groupByKey="true"' }}</h6>
        <div class="demo-component relative">
          <v-tags-multiselect
            v-if="reloadByI18n && mode == 'byOrder'"
            v-model="byOrder"
            :merge="false"
            conjunction="OR"
          >
            <v-tag-dropdown value="country">
              <v-tag-option title><i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}</v-tag-option>
              <v-tag-option value="Māre">{{ $t(`ui.data.country.Māre`) }}</v-tag-option>
              <v-tag-option value="Eldia">{{ $t(`ui.data.country.Eldia`) }}</v-tag-option>
            </v-tag-dropdown>
            <v-tag-dropdown value="name">
              <v-tag-option title><i class="fa fa-user"></i> {{ $t(`ui.general.Name`) }}</v-tag-option>
              <v-tag-option value="Eren Yeager">{{ $t(`ui.data.name.Eren Yeager`) }}</v-tag-option>
              <v-tag-option value="Armin Arlert">{{ $t(`ui.data.name.Armin Arlert`) }}</v-tag-option>
            </v-tag-dropdown>
          </v-tags-multiselect>
          <v-tags-multiselect
            v-if="reloadByI18n && mode == 'byKey'"
            v-model="byKey"
            :merge="false"
            conjunction="OR"
            groupByKey
          >
            <v-tag-dropdown value="country">
              <v-tag-option title><i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}</v-tag-option>
              <v-tag-option value="Māre">{{ $t(`ui.data.country.Māre`) }}</v-tag-option>
              <v-tag-option value="Eldia">{{ $t(`ui.data.country.Eldia`) }}</v-tag-option>
            </v-tag-dropdown>
            <v-tag-dropdown value="name">
              <v-tag-option title><i class="fa fa-user"></i> {{ $t(`ui.general.Name`) }}</v-tag-option>
              <v-tag-option value="Eren Yeager">{{ $t(`ui.data.name.Eren Yeager`) }}</v-tag-option>
              <v-tag-option value="Armin Arlert">{{ $t(`ui.data.name.Armin Arlert`) }}</v-tag-option>
            </v-tag-dropdown>
          </v-tags-multiselect>
        </div>
        <pre class="v-model-output"><code>{{ format(mode == 'byOrder' ? byOrder : byKey) }}</code></pre>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.v-model-output {
  margin: 6px 0 24px;
  padding: 8px 12px;
  max-height: 16em;
  overflow: auto;
  font-size: 0.85em;
}

.v-model-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.v-model-notice {
  font-weight: bold;
}

.v-model-compare {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}
</style>
