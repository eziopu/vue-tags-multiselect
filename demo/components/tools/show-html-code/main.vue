<script>
import PackageAttributes from '../mixins/package-attributes.js'
import { generalDemoCode } from './code.js'

// GeneralDemo 目前設定的模板（props 與 GeneralDemo 相同，由 mixin 合併預設值）
export default {
  name: 'show-html-code',
  mixins: [PackageAttributes],
  computed: {
    code() {
      return generalDemoCode({
        app: this.appAttributes,
        slots: this.appSlots,
        dropdown: this.appDropdown,
        option: this.appOption,
        t: this.$t
      })
    }
  }
}
</script>

<template>
  <CodeBlock :code="code" />
</template>
