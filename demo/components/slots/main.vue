<script>
export default {
  name: 'other-slots'
}
</script>
<script setup>
import OptionOr from './option-or.vue'
import OptionUndo from './option-undo.vue'
import TagSeparator from './tag-separator.vue'
import TagValue from './tag-value.vue'
import Loading from './loading.vue'
import DropdownLoading from './dropdown-loading.vue'
</script>

<template>
  <div id="other-slots">
    <OptionOr />
    <OptionUndo />
    <TagSeparator />
    <TagValue />
    <Loading />
    <DropdownLoading />
  </div>
</template>
