<script>
export default {
  name: 'custom-style__css-variables'
}
</script>
<script setup>
import ShowCodeStyle from './show-html-code/css-variables.vue'
const i18n = 'ui.page.customStyle.css-variables'

// 和 src/main.vue 樣式開頭的清單一致；說明在 locale 的 items 底下
const variables = [
  { name: 'tag-spacing', value: '3px' },
  { name: 'border-color', value: '#22242626' },
  { name: 'divider-color', value: 'border-color' },
  { name: 'background', value: 'transparent' },
  { name: 'color', value: 'inherit' },
  { name: 'dropdown-background', value: 'white' },
  { name: 'dropdown-color', value: 'inherit' },
  { name: 'dropdown-max-height', value: '300px' },
  { name: 'dropdown-loading-background', value: '#f2f2f2a1' },
  { name: 'option-hover-background', value: '#f2f2f2' },
  { name: 'option-hover-color', value: 'inherit' },
  { name: 'tag-background', value: '#ebebeb' },
  { name: 'tag-color', value: 'inherit' },
  { name: 'tag-title-background', value: '#d8d8d8' },
  { name: 'tag-title-color', value: 'CanvasText' },
  { name: 'tag-operator-background', value: '#e4e4e4' },
  { name: 'tag-operator-color', value: 'inherit' },
  { name: 'icon-color', value: '#a2a2a2' },
  { name: 'loading-color', value: '#c8c8c8' },
  { name: 'loading-track-color', value: '#ebebeb' },
  { name: 'error-color', value: 'red' }
]
</script>

<template>
  <div id="custom-style__css-variables" class="demo">
    <ToolTitle><span v-html="$t(`${i18n}.title`)"></span></ToolTitle>

    <div class="depiction">
      <p v-html="$t(`${i18n}.mains.1`)"></p>
      <p v-html="$t(`${i18n}.mains.2`)"></p>
      <p v-html="$t(`${i18n}.mains.3`)"></p>
      <p v-html="$t(`${i18n}.mains.4`)"></p>

      <div class="demo__table css-variables__table">
        <div class="row titles">
          <div v-for="column in ['name', 'default', 'description']" :key="column">
            <h4>{{ $t(`${i18n}.columns.${column}`) }}</h4>
          </div>
        </div>
        <div class="row" v-for="item in variables" :key="item.name">
          <div><code class="tag">--v-tags-multiselect__{{ item.name }}</code></div>
          <div><code class="tag">{{ item.value }}</code></div>
          <div v-html="$t(`${i18n}.items.${item.name}`)"></div>
        </div>
      </div>

      <p v-html="$t(`${i18n}.example`)"></p>
      <ShowCodeStyle></ShowCodeStyle>
    </div>
  </div>
</template>

<style scoped lang="scss">
.css-variables__table {
  margin-bottom: 1rem;

  @media (min-width: 576px) {
    .row > div:nth-child(1) {
      width: 45%;
    }
    .row > div:nth-child(2) {
      width: 20%;
    }
    .row > div:nth-child(3) {
      width: 35%;
    }
  }

  @media (max-width: 575px) {
    .row > div {
      width: 100%;
    }
    .row.titles {
      display: none;
    }
  }
}
</style>
