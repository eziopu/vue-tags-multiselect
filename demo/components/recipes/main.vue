<script>
export default {
  name: 'recipes-page'
}
</script>

<script setup>
import ApiQuery from './api-query.vue'
import UrlSync from './url-sync.vue'
import RemoteSearch from './remote-search.vue'
import Labels from './labels.vue'

const i18n = 'ui.page.recipes'
</script>

<template>
  <div id="recipes">
    <div class="depiction">
      <p v-html="$t(`${i18n}.intro`)"></p>
    </div>
    <ApiQuery />
    <UrlSync />
    <RemoteSearch />
    <Labels />
  </div>
</template>

<style lang="scss">
// 不用 scoped：樣式給底下四個範例元件共用（scoped 只套用到本元件自己 template 裡的元素）
#recipes {
  .recipes-output {
    margin: 6px 0 12px;
    padding: 8px 12px;
    overflow: auto;
    font-size: 0.85em;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .recipes-dot {
    display: inline-block;
    width: 0.6em;
    height: 0.6em;
    border-radius: 50%;
    vertical-align: 0.05em;

    &--open {
      background: #2da44e;
    }
    &--closed {
      background: #8250df;
    }
  }

  .recipes-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.6em;
    height: 1.6em;
    border-radius: 50%;
    background: #ddf4ff;
    color: #0969da;
    font-size: 0.75em;
    font-weight: bold;
    vertical-align: middle;
  }
}
</style>
