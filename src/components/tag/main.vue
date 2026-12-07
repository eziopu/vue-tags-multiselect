<template>
  <div
    class="v-tag"
    :class="[
      tag.classList,
      {
        editing: childrenEditing,
      },
    ]"
  >
    <div
      v-if="tag.titleElm"
      v-html="tag.titleElm"
      :class="{
        'v-tag__title': true,
        'no-value': !tag.values && !tag.value,
      }"
    />
    <!-- operatorElm 是 dropdown 設定的 label（開發者寫的 HTML）；沒有時是 pushTag() 指定的運算子，用純文字 -->
    <div v-if="isOperatorVisible && tag.operatorElm != null" class="v-tag__operator" v-html="tag.operatorElm" />
    <div v-else-if="isOperatorVisible" class="v-tag__operator">{{ tag.operator }}</div>
    <ValueRender v-if="tag.valueElm || tag.value" :tag="toTagValueProp(tag)">
      <template #tag-value="slotProps"><slot name="tag-value" v-bind="slotProps" /></template>
    </ValueRender>

    <div class="v-tag__values" v-if="tag.values">
      <template
        v-for="(value, childIndex) in tag.values"
        :key="value.id"
      >
        <ValueRender :tag="value">
          <template #tag-value="slotProps"><slot name="tag-value" v-bind="slotProps" /></template>
        </ValueRender>
        <div
          v-if="childIndex + 1 != tag.values.length"
          class="v-tag__separator"
          :class="{ 'v-tag__separator--comma': $slots['tag-separator'] == undefined }"
          :key="`conjunction-${value.id}`"
        >
          <slot name="tag-separator">,</slot>
        </div>
      </template>
    </div>

    <PartialClose v-if="isDeleteVisible" :label="removeLabel" @click="deletes" />
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import ValueRender from './value/index.vue'
import PartialClose from '../partial/close.vue'

import { computed, inject } from 'vue'
import { DEFAULT_OPERATOR } from '../../models'
import htmlToText from '../../utils/htmlToText'
import type { TagComponentProp, TagValueComponentProp } from '../../types'
import {
  appPropsKey,
  appIsLockKey,
  appEditTagIdKey,
  appDeleteTagsKey,
  appAriaLabelsKey,
  logKey,
} from '../../injectionKeys'

defineOptions({ name: 'VTag' })

const props = defineProps({
  tag: {
    type: Object as PropType<TagComponentProp>,
    default: () => ({}),
  },
})

// ============== INJECT ================

const appProps = inject(appPropsKey)!
const appIsLock = inject(appIsLockKey)!
const appEditTagId = inject(appEditTagIdKey)!
const appDeleteTags = inject(appDeleteTagsKey)!
const log = inject(logKey)!
const appAriaLabels = inject(appAriaLabelsKey)!

// ============== COMPUTED ==============

const childrenEditing = computed(() => {
  if (appEditTagId.value == -1) return false

  const tag = props.tag
  const ids = tag.values ? tag.values.map((t) => t.id) : [tag.id ?? -1]

  return ids.includes(appEditTagId.value)
})

// 預設的「等於」不顯示，維持 1.x 的外觀
const isOperatorVisible = computed(() => {
  const { operator } = props.tag
  return operator != null && operator !== DEFAULT_OPERATOR
})

const deleteWhere = computed(() => {
  const where = appProps.deleteIcon
  if (where == 'edit' || where == 'none') return where
  return 'always'
})

const isDeleteVisible = computed(() => {
  const { tag } = props
  const hasData = tag.value || tag.values
  if (!hasData) return false
  if (deleteWhere.value == 'none') return false
  if (deleteWhere.value == 'edit') {
    return childrenEditing.value
  }
  if (deleteWhere.value == 'always') return true
  return false
})

// 刪除鈕的名稱接上 tag 的文字（標題、運算子、值），螢幕閱讀器才知道刪的是哪一個
const removeLabel = computed(() => {
  const { tag } = props
  const valueText = (value: { value?: string | null; valueElm?: string | null; displayValue?: boolean }) =>
    !value.displayValue && value.valueElm ? htmlToText(value.valueElm) : value.value ?? ''
  const parts = [
    tag.titleElm ? htmlToText(tag.titleElm) : '',
    isOperatorVisible.value ? (tag.operatorElm ? htmlToText(tag.operatorElm) : tag.operator ?? '') : '',
    ...(tag.values ? tag.values.map(valueText) : [valueText(tag)]),
  ]
  return [appAriaLabels.value.removeTag, ...parts].filter((part) => part !== '').join(' ')
})

// ============== METHODS ==============

const deletes = (event: Event) => {
  event.preventDefault()
  if (appIsLock.value == true) {
    log('tag delete', 'method is not available while the app is locked', 'warning')
    return
  }

  const tag = props.tag
  const ids = tag.values ? tag.values.map((value) => value.id) : [tag.id ?? -1]
  appDeleteTags(ids)
  return
}

// TagComponentProp.id 為 optional，但 ValueRender 需要 TagValueComponentProp（id required）
// v-if="tag.valueElm || tag.value" 條件下 tag 必為有 id 的完整 tag
const toTagValueProp = (t: TagComponentProp) => t as unknown as TagValueComponentProp
</script>

<style scoped lang="scss">
.v-tag {
  & {
    display: flex;
    background-color: var(--v-tags-multiselect__tag-background, #ebebeb);
    color: var(--v-tags-multiselect__tag-color, inherit);
    transition: background-color 0.3s ease;
  }

  .v-tag__values {
    display: inline-flex;

    .v-tag__separator {
      padding: 0px 2px;

      // 預設的逗號貼著前一個值（抵掉值的右 padding），後面留一個空格左右的距離；slot 自訂的內容維持左右對稱
      &.v-tag__separator--comma {
        padding: 0px;
        margin-inline-start: -6px;
      }
    }
  }

  .v-tag__title,
  .v-tag__operator,
  .v-tag__value {
    display: flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
    padding: 0px 6px;
    transition: background-color 0.5s ease;
  }

  // CanvasText 就是原本的 color: initial
  .v-tag__title {
    color: var(--v-tags-multiselect__tag-title-color, CanvasText);
    background-color: var(--v-tags-multiselect__tag-title-background, #d8d8d8);

    border-radius: 0;

    border-start-start-radius: inherit;
    border-end-start-radius: inherit;
  }
  .v-tag__title.no-value {
    border-radius: inherit;
  }

  // 文字色跟著 tag（用 initial 會在深色 color-scheme 下變成白字配淺底）
  .v-tag__operator {
    color: var(--v-tags-multiselect__tag-operator-color, inherit);
    background-color: var(--v-tags-multiselect__tag-operator-background, #e4e4e4);
    font-weight: bold;
  }
}
</style>
