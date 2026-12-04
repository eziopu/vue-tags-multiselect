<script>
export default {
  name: 'option-or'
}
</script>

<script setup>
import { ref } from 'vue'
import { SLOTS } from '@models/attributes/default.js'
import ShowHtmlCode from '@tools/show-html-code/main.vue'

const demoStatus = ref([])
const optionOr = ref('')
</script>

<template>
  <div id="option-or" class="demo" :class="demoStatus">
    <ToolTitle>Option OR conjunction</ToolTitle>

    <div class="depiction">
      {{ $t(`attributes.slots.option-or`) }}
    </div>

    <div class="attributes flex-between to5-5">
      <LabelAndControls
        model="input"
        label="option-or"
        v-model="optionOr"
        :placeholder="`default : ${SLOTS.optionOr}`"
      />
    </div>

    <div class="flex-between to5-5">
      <div>
        <ShowHtmlCode
          class="tag prettyprint lang-html customize"
          :slots="{
            optionOr: optionOr || '...'
          }"
          :dropdown="{
            country: { isDisplayForDemo: false },
            name: { isDisplayForDemo: false },
            remark: { isDisplayForDemo: false }
          }"
        />
      </div>

      <GeneralDemo
        class="demo-app"
        v-model="demoStatus"
        :autoFocus="true"
        :displayShowCodeBtn="false"
        :slots="{
          optionOr: optionOr
        }"
        :dropdown="{
          name: { isDisplayForDemo: false }
        }"
        :option="{
          country: [{}, { selected: true }]
        }"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use './assets/stylesheets.scss';
</style>
