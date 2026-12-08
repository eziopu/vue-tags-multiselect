<script>
export default {
  name: 'upgrading-page'
}
</script>

<script setup>
// 與根目錄 README.md 的「Upgrading from 1.x」是同一份清單，改了其中一邊要同步另一邊
const i18n = 'ui.page.upgrading'

// 名稱本身不分語系，只有「位置」與補充說明要翻譯（補充說明自帶括號；英文的前面帶空格，中文用全形括號不加）
const renamed = [
  { where: 'prop', from: 'search', to: 'searchable' },
  { where: 'prop', from: 'create', to: 'creatable' },
  { where: 'slot', from: 'tag-conjunction', to: 'tag-separator' },
  { where: 'slot', from: 'option-OR-conjunction', to: 'option-or' },
  { where: 'status', from: 'delect-down', to: 'select-done' },
  { where: 'placeholders', from: 'selectDown', to: 'selectDone' },
  { where: 'expose', from: 'clear()', to: 'clearInput()' },
  { where: 'options', from: 'element', to: 'html' },
  { where: 'pushTag', from: 'valueElm', to: 'html' },
  { where: 'pushTag', from: 'titleElm', to: 'titleHtml' },
  { where: 'pushTag', from: 'classList', to: 'class', fromNote: 'classFrom', toNote: 'classTo' },
  { where: 'css', from: 'v-tag__values--conjunction', to: 'v-tag__separator' },
  { where: 'umd', from: "window['vue-tags-multiselect']", to: 'VueTagsMultiselect' }
]

// name：屬性名稱（不翻譯）；label：要翻譯的說明
const defaults = [
  { name: 'conjunction', from: "''", to: 'null', note: 'emptyString' },
  { name: 'tagPosition', from: "''", to: "'inline'", note: 'emptyString' },
  { label: 'separator', from: "'&'", to: "','", note: 'separatorSlot' },
  { name: 'placeholders.loading', from: "'Wait a moment, please.'", to: "'Loading…'" },
  { name: 'placeholders.selectDone', from: "'Selected End.'", to: "'All options selected'" },
  { name: 'placeholders.finish', from: "'Finish.'", to: "'Nothing more to add'" },
  { name: 'placeholders.tagValueRepeat', from: "'repeat !'", to: "'Already added'" }
]

// 各段的項目數（locale 以 "1"、"2"… 編號）
const lists = {
  install: 6,
  why: 7,
  events: 4,
  behavior: 10,
  new: 10
}
</script>

<template>
  <div id="upgrading" class="demo">
    <div class="depiction">
      <p>{{ $t(`${i18n}.intro`) }}</p>
    </div>

    <ToolTitle>{{ $t(`${i18n}.install.title`) }}</ToolTitle>
    <ul class="upgrading__list">
      <li v-for="n in lists.install" :key="n" v-html="$t(`${i18n}.install.items.${n}`)"></li>
    </ul>

    <ToolTitle>{{ $t(`${i18n}.renamed.title`) }}</ToolTitle>
    <div class="demo__table upgrading__table">
      <div class="row titles">
        <div v-for="column in ['where', 'from', 'to']" :key="column">
          <h4>{{ $t(`${i18n}.renamed.columns.${column}`) }}</h4>
        </div>
      </div>
      <div class="row" v-for="(item, index) in renamed" :key="index">
        <div>{{ $t(`${i18n}.renamed.where.${item.where}`) }}</div>
        <div>
          <code class="tag">{{ item.from }}</code>
          <span v-if="item.fromNote">{{ $t(`${i18n}.renamed.notes.${item.fromNote}`) }}</span>
        </div>
        <div>
          <code class="tag">{{ item.to }}</code>
          <span v-if="item.toNote">{{ $t(`${i18n}.renamed.notes.${item.toNote}`) }}</span>
        </div>
      </div>
    </div>
    <ToolTitle element="h4">{{ $t(`${i18n}.why.title`) }}</ToolTitle>
    <ul class="upgrading__list">
      <li v-for="n in lists.why" :key="n" v-html="$t(`${i18n}.why.items.${n}`)"></li>
    </ul>

    <ToolTitle>{{ $t(`${i18n}.defaults.title`) }}</ToolTitle>
    <div class="demo__table upgrading__table">
      <div class="row titles">
        <div v-for="column in ['where', 'from', 'to']" :key="column">
          <h4 v-if="column != 'where'">{{ $t(`${i18n}.renamed.columns.${column}`) }}</h4>
        </div>
      </div>
      <div class="row" v-for="(item, index) in defaults" :key="index">
        <div>
          <code v-if="item.name" class="tag">{{ item.name }}</code>
          <span v-else>{{ $t(`${i18n}.defaults.${item.label}`) }}</span>
        </div>
        <div><code class="tag">{{ item.from }}</code></div>
        <div>
          <code class="tag">{{ item.to }}</code>
          <span v-if="item.note" v-html="$t(`${i18n}.defaults.notes.${item.note}`)"></span>
        </div>
      </div>
    </div>

    <template v-for="section in ['events', 'behavior', 'new']" :key="section">
      <ToolTitle>{{ $t(`${i18n}.${section}.title`) }}</ToolTitle>
      <ul class="upgrading__list">
        <li v-for="n in lists[section]" :key="n" v-html="$t(`${i18n}.${section}.items.${n}`)"></li>
      </ul>
    </template>
  </div>
</template>

<style scoped lang="scss">
.upgrading__list {
  margin-bottom: 2rem;

  li {
    margin-bottom: 0.5rem;
  }
}

.upgrading__table {
  margin-bottom: 1rem;

  @media (min-width: 576px) {
    .row > div:nth-child(1) {
      width: 30%;
    }
    .row > div:nth-child(2),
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
