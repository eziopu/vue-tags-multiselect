<script>
import ReloadByI18n from '@tools/mixins/reload-by-i18n.js'

export default {
  name: 'dropdown-operators',
  mixins: [ReloadByI18n]
}
</script>

<script setup>
import { ref } from 'vue'

const i18n = 'ui.page.operators'

// 字串簡寫：value 與顯示文字相同
const ageOperators = ['=', '!=', '>', '>=', '<', '<=']
// 物件寫法：label 可放 HTML，v-model 輸出的是 value
const statusOperators = [
  { value: 'is', label: '<b>is</b>' },
  { value: 'not', label: '<i>is not</i>' }
]

const ageResult = ref([])
const statusResult = ref([])

// 兩個示範共用；'null' 即預設模式（先點 OR 才能重複選同一個 key）
const conjunction = ref('null')

const format = (value) => JSON.stringify(value, null, 2)
</script>

<template>
  <div id="dropdown-operators" class="demo">
    <ToolTitle>Operators</ToolTitle>

    <div class="depiction">
      {{ $t(`attributes.dropdown.operators`) }}
      <ul>
        <li v-for="index in [1, 2, 3, 4, 5]" :key="index">
          <p v-html="$t(`${i18n}.mains.${index}`)"></p>
        </li>
      </ul>
    </div>

    <div class="dropdown-operators__controls">
      <LabelAndControls label="conjunction" v-model="conjunction" :values="['null', 'OR', 'AND']" />
    </div>

    <div class="dropdown-operators__demos">
      <div>
        <h6>{{ $t(`${i18n}.demos.string`) }}</h6>
        <div class="demo-component relative">
          <v-tags-multiselect
            v-if="reloadByI18n"
            :key="conjunction"
            v-model="ageResult"
            :conjunction="conjunction == 'null' ? null : conjunction"
          >
            <v-tag-dropdown value="age" custom :operators="ageOperators">
              <v-tag-option title><i class="fa fa-user"></i> Age (custom)</v-tag-option>
              <v-tag-option value="18">18</v-tag-option>
              <v-tag-option value="30">30</v-tag-option>
              <v-tag-option value="60">60</v-tag-option>
            </v-tag-dropdown>
            <v-tag-dropdown value="country">
              <v-tag-option title><i class="fa fa-flag"></i> {{ $t(`ui.general.Country`) }}</v-tag-option>
              <v-tag-option value="Māre">{{ $t(`ui.data.country.Māre`) }}</v-tag-option>
              <v-tag-option value="Eldia">{{ $t(`ui.data.country.Eldia`) }}</v-tag-option>
            </v-tag-dropdown>
          </v-tags-multiselect>
        </div>
        <pre class="prettyprint lang-html customize"><code>&lt;v-tag-dropdown value="age" custom
  :operators="['=', '!=', '&gt;', '&gt;=', '&lt;', '&lt;=']"
&gt;...&lt;/v-tag-dropdown&gt;</code></pre>
        <pre class="dropdown-operators__output"><code>{{ format(ageResult) }}</code></pre>
      </div>

      <div>
        <h6>{{ $t(`${i18n}.demos.object`) }}</h6>
        <div class="demo-component relative">
          <v-tags-multiselect
            v-if="reloadByI18n"
            :key="conjunction"
            v-model="statusResult"
            :conjunction="conjunction == 'null' ? null : conjunction"
          >
            <v-tag-dropdown value="status" :operators="statusOperators">
              <v-tag-option title>Status</v-tag-option>
              <v-tag-option value="open">open</v-tag-option>
              <v-tag-option value="closed">closed</v-tag-option>
            </v-tag-dropdown>
          </v-tags-multiselect>
        </div>
        <pre class="prettyprint lang-html customize"><code>&lt;v-tag-dropdown value="status"
  :operators="[
    { value: 'is', label: '&lt;b&gt;is&lt;/b&gt;' },
    { value: 'not', label: '&lt;i&gt;is not&lt;/i&gt;' }
  ]"
&gt;...&lt;/v-tag-dropdown&gt;</code></pre>
        <pre class="dropdown-operators__output"><code>{{ format(statusResult) }}</code></pre>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dropdown-operators__controls {
  margin-bottom: 12px;
}

.dropdown-operators__demos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;

  h6 {
    margin-bottom: 6px;
  }
}

.dropdown-operators__output {
  margin-top: 6px;
  padding: 8px 12px;
  max-height: 14em;
  overflow: auto;
  font-size: 0.85em;
}
</style>
