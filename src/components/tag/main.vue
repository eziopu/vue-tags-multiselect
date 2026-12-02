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
        :key="`v-tag__value--${childIndex}`"
      >
        <ValueRender :tag="value">
          <template #tag-value="slotProps"><slot name="tag-value" v-bind="slotProps" /></template>
        </ValueRender>
        <div
          v-if="childIndex + 1 != tag.values.length"
          class="v-tag__values--conjunction"
          :key="`v-tag__values--conjunction--${childIndex}`"
        >
          <slot name="tag-conjunction">&</slot>
        </div>
      </template>
    </div>

    <PartialClose
      v-if="isDeleteVisible"
      @click="deletes"
      :disabled="appIsLock == false"
    >
    </PartialClose>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import ValueRender from './value/index.vue'
import PartialClose from '../partial/close.vue'

import { computed, inject } from 'vue'
import { DEFAULT_OPERATOR } from '../../models'
import type { TagComponentProp, TagValueComponentProp } from '../../types'
import {
  appPropsKey,
  appIsLockKey,
  appEditTagIndexKey,
  appDeleteTagsKey,
} from '../../injectionKeys'

defineOptions({ name: 'v-tag' })

const props = defineProps({
  tag: {
    type: Object as PropType<TagComponentProp>,
    default: () => ({}),
  },
})

// ============== INJECT ================

const appProps = inject(appPropsKey)!
const appIsLock = inject(appIsLockKey)!
const appEditTagIndex = inject(appEditTagIndexKey)!
const appDeleteTags = inject(appDeleteTagsKey)!

// ============== COMPUTED ==============

const childrenEditing = computed(() => {
  if (appEditTagIndex.value == -1) return false

  const tag = props.tag
  const indexs = tag.values
    ? tag.values.map((t) => t.index)
    : [tag.index ?? -1]

  return indexs.includes(appEditTagIndex.value)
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

// ============== METHODS ==============

const deletes = (event: Event) => {
  event.preventDefault()
  if (appIsLock.value == true) {
    console.log(
      '[v-tags-multiselect]: tag delete method is not available while the app is locked'
    )
    return
  }

  const tag = props.tag
  let indexs = [tag.index ?? -1]
  if (tag.values) {
    indexs = tag.values.map((value) => value.index)
  }
  appDeleteTags(indexs)
  return
}

// TagComponentProp.index 為 optional，但 ValueRender 需要 TagValueComponentProp（index required）
// v-if="tag.valueElm || tag.value" 條件下 tag 必為有 index 的完整 tag
const toTagValueProp = (t: TagComponentProp) => t as unknown as TagValueComponentProp
</script>

<style scoped lang="scss">
.v-tag {
  & {
    display: flex;
    background-color:#ebebeb;
    transition: background-color 0.3s ease;
  }

  .v-tag__values {
    display: inline-flex;

    .v-tag__values--conjunction {
      padding: 0px 2px;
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

  .v-tag__title {
    color: initial;
    background-color: #d8d8d8;

    border-radius: 0;

    border-top-left-radius: inherit;
    border-bottom-left-radius: inherit;
  }
  .v-tag__title.no-value {
    border-radius: inherit;
  }

  // 文字色跟著 tag（用 initial 會在深色 color-scheme 下變成白字配淺底）
  .v-tag__operator {
    color: inherit;
    background-color: #e4e4e4;
    font-weight: bold;
  }

  .v-tag__value {
    &.no-lable {
      border-top-left-radius: inherit;
      border-bottom-left-radius: inherit;
    }

    &.no-delete {
      border-top-right-radius: inherit;
      border-bottom-right-radius: inherit;
    }
  }
}
</style>
