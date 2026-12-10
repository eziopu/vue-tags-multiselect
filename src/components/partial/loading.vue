<template>
  <div class="v-partial-loading">
    <i class="v-partial-loading__icon"></i>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'PartialLoading' })
</script>

<style scoped lang="scss">
.v-partial-loading {
  & {
    display: flex;
    align-items: center;
  }
  i.v-partial-loading__icon {
    border: 4px solid var(--v-tags-multiselect__loading-track-color, #ebebeb);
    border-top: 4px solid var(--v-tags-multiselect__loading-color, #c8c8c8);
    border-radius: 80%;
    width: 16px;
    height: 16px;
    animation: spin 1s linear infinite;
    // 減少動態時放慢、不停：仍看得出正在載入
    @media (prefers-reduced-motion: reduce) {
      animation-duration: 6s;
    }
  }
  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
