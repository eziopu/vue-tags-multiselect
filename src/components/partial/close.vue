<template>
  <!-- 不進 Tab 順序（元件只留輸入框一個停駐點，鍵盤用 Backspace 刪除）；mousedown 不搶走輸入框的焦點 -->
  <button
    type="button"
    class="v-partial__close-icon"
    tabindex="-1"
    :aria-label="label"
    @mousedown.prevent
  >
    <span class="v-partial__close-icon--left" aria-hidden="true"></span>
    <span class="v-partial__close-icon--right" aria-hidden="true"></span>
  </button>
</template>

<script setup lang="ts">
defineOptions({ name: 'PartialClose' })

defineProps<{
  /** 螢幕閱讀器唸的名稱 */
  label?: string
}>()
</script>

<style scoped lang="scss">
.v-partial__close-icon {
  position: relative;
  width: 26px;
  display: inline-flex;
  align-items: center;
  align-content: center;
  justify-content: center;
  transition: background-color 0.5s ease;
  // 清掉 button 的預設外觀
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  color: inherit;
  cursor: pointer;

  border-start-end-radius: inherit;
  border-end-end-radius: inherit;

  .v-partial__close-icon--left,
  .v-partial__close-icon--right {
    display: block;
    position: relative;
    width: 2px;
    height: 18px;
    background-color: var(--v-tags-multiselect__icon-color, #a2a2a2);
    transition: background-color 0.5s ease;
  }

  .v-partial__close-icon--left {
    transform: rotate(-45deg);
  }

  .v-partial__close-icon--right {
    margin-inline-start: -2px;
    transform: rotate(45deg);
  }
}
</style>
