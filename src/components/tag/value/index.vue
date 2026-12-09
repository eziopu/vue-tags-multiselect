<template>
  <div
    class="v-tag__value"
    :class="{
      editing: editMyself,
      pointer: isEditVisible
    }"
    :data-tag-id="tag.id"
    tabindex="-1"
    @click="handleClick"
  >
    <div v-if="editByInput && isInputValueRepeat" :id="warningId" class="v-tag__value--warning">
      {{ tagValueRepeatText }}
    </div>

    <div
      v-show="tag.custom == false || !editByInput"
      class="v-tag__value--content"
      :class="{
        transition: appProps.transition,
        outline: editMyself
      }"
      tabindex="-1"
      ref="elTagValueContent"
      @blur="blur"
    >
      <!-- 沒給 tag-value slot、或 slot 對這個 tag 沒渲染任何東西時，顯示預設內容 -->
      <slot name="tag-value" :tag="slotTag">
        <!-- option 的內容直接渲染它的 slot；沒有時（pushTag() 的 html）才用 HTML 快照。
             value 可能來自使用者輸入或外部 v-model，一律純文字 -->
        <span v-if="valueContent != null" class="v-tag__value--html">
          <OptionContent :content="valueContent" />
        </span>
        <span v-else-if="valueHtml != null" class="v-tag__value--html" v-html="valueHtml" />
        <template v-else>{{ tag.value }}</template>
      </slot>
    </div>
    <input
      type="text"
      class="v-tag__value--input"
      :class="{ error: isInputValueRepeat }"
      v-show="editByInput"
      v-model="inputValue"
      :readonly="isLocked"
      ref="elInput"
      :aria-label="inputLabel || undefined"
      :aria-invalid="isInputValueRepeat ? 'true' : 'false'"
      :aria-describedby="editByInput && isInputValueRepeat ? warningId : undefined"
      :style="{ width: inputWidth }"
      @keydown="handleKeydown"
      @keyup="handleKeyup"
      @focus="elInputFocus"
      @blur="handleInputBlur"
    />
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import type { PropType } from 'vue'
import type { TagsGroupByKeyValueModel } from '../../../types'
import toTagToken from '../../../utils/toTagToken'
import useDelete from './composables/useDelete'
import useInput from './composables/useInput'
import useValue from './composables/useValue'
import useKeyboard from './composables/useKeyboard'
import OptionContent from '../option-content'
import useUniqueId from '../../../composables/useUniqueId'

defineOptions({ name: 'VTagValue' })

const props = defineProps({
  tag: {
    type: Object as PropType<TagsGroupByKeyValueModel>,
    default: () => ({})
  },
  /** 就地編輯輸入框的名稱（螢幕閱讀器），由 tag 組好傳進來，例如「Edit Age」 */
  inputLabel: {
    type: String,
    default: ''
  }
})

// 重複提示的 id：提示顯示時由輸入框的 aria-describedby 指過來
const warningId = useUniqueId('v-tag-value-warning')

const { deleteTag } = useDelete(props)
const {
  elInput,
  inputValue,
  isLocked,
  inputWidth,
  isInputValueRepeat,
  nextWillDelete,
  valueRepeatFlashing,
  isDuplicateValue,
  commitInput,
  revertInput,
  elInputFocus,
  elInputBlur,
  blur
} = useInput(props, { deleteTag })
const {
  appProps,
  tagValueRepeatText,
  isEditVisible,
  elTagValueContent,
  editByInput,
  editMyself,
  handleClick
} = useValue(props, { elInput, inputValue })
const { handleKeydown, handleKeyup, handleBlur } = useKeyboard(props, {
  elInput,
  inputValue,
  nextWillDelete,
  editByInput,
  deleteTag,
  valueRepeatFlashing,
  isDuplicateValue,
  commitInput,
  revertInput
})

// 寫成函式：兩個呼叫寫在 template 裡，prettier（semi: false）會拆成沒有分號的多行，Vue 的 template 編譯器解析不了
const handleInputBlur = (): void => {
  handleBlur()
  elInputBlur()
}

// option 的 HTML；displayValue 或沒有 option HTML（使用者輸入的值）時為 null，改顯示純文字的 value
const valueHtml = computed(() => {
  const tag = props.tag
  return tag.displayValue || !tag.valueElm ? null : tag.valueElm
})
const valueContent = computed(() => (valueHtml.value == null ? null : props.tag.valueContent))

const slotTag = computed(() => toTagToken(props.tag))
</script>

<style scoped lang="scss">
.v-tag__value {
  &:focus,
  .v-tag__value--content:focus {
    outline: none;
  }

  &.pointer {
    cursor: pointer;
  }

  .v-tag__value--input {
    outline: none;
    line-height: 0em;
    transition: color 0.2s ease-in-out;

    &.error,
    &.error:focus {
      border: 1px solid var(--v-tags-multiselect__error-color, red);
      // 文字變淡（跟著目前的文字色，深色主題也看得到）
      color: color-mix(in srgb, currentColor 50%, transparent);
      @media (prefers-reduced-motion: no-preference) {
        animation: shake 0.2s;
      }
    }
  }

  .v-tag__value--content {
    // 包 option HTML 的 span 不影響排版
    .v-tag__value--html {
      display: contents;
    }
    // 底線從文字的起點長出來（RTL 時從右邊）
    &.transition:after {
      transform-origin: 0% 50%;
      @media (prefers-reduced-motion: no-preference) {
        transition: transform 250ms ease-in-out;
      }
    }
    &.transition:dir(rtl):after {
      transform-origin: 100% 50%;
    }
    &:after {
      display: block;
      content: '';
      outline: solid 1px;
      transform: scaleX(0);
    }
    &.outline:after {
      transform: scaleX(1);
    }
  }

  .v-tag__value--warning {
    position: absolute;
    // left: 10px;
    z-index: 1;
    text-shadow: 0px 0px 4px var(--v-tags-multiselect__error-color, red);
  }

  @keyframes shake {
    0% {
      transform: translateX(0);
    }
    25% {
      transform: translateX(-2px);
    }
    50% {
      transform: translateX(2px);
    }
    75% {
      transform: translateX(-2px);
    }
    100% {
      transform: translateX(0);
    }
  }
}
</style>
