<script>
export default {
  name: 'app-aria-labels'
}
</script>

<script setup>
const i18nAppPath = 'attributes.app'
const defaults = {
  input: 'Search',
  listbox: 'Options',
  removeTag: 'Remove',
  clear: 'Clear',
  tagAdded: 'Added',
  tagRemoved: 'Removed',
  editTag: 'Edit'
}
</script>

<template>
  <div id="aria-labels" class="demo">
    <ToolTitle>Aria labels</ToolTitle>

    <div class="depiction">
      <p>{{ $t(`${i18nAppPath}.ariaLabels`) }}</p>
      <p>{{ $t(`${i18nAppPath}.ariaLabels__detail`) }}</p>
    </div>

    <table class="aria-labels__table">
      <thead>
        <tr>
          <th>{{ $t('ui.general.Attribute') }}</th>
          <th>{{ $t('ui.general.Description') }}</th>
          <th>{{ $t('ui.general.Default') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(value, key) in defaults" :key="key">
          <td><code>{{ key }}</code></td>
          <td>{{ $t(`${i18nAppPath}.ariaLabels__keys.${key}`) }}</td>
          <td><code>{{ value }}</code></td>
        </tr>
      </tbody>
    </table>

    <pre class="aria-labels__code"><code>&lt;v-tags-multiselect :aria-labels="{ input: '篩選條件', removeTag: '刪除' }"&gt;</code></pre>
  </div>
</template>

<style scoped lang="scss">
.aria-labels__table {
  width: 100%;
  margin: 0.5rem 0;
  border-collapse: collapse;

  th,
  td {
    padding: 4px 8px;
    border-bottom: 1px solid #22242626;
    text-align: left;
    vertical-align: top;
  }
}
</style>
