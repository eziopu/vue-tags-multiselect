<template>
  <div
    class="v-option"
    ref="elOption"
    :id="optionId"
    role="option"
    :aria-selected="isKeyboardActive"
    :class="{
      title: props.title == true,
      disabled: isDisabled,
      divided: props.divided,
      hover: isHighlighted,
      'no-value': props.value == undefined || props.value == '',
      hidden: isDuplicateOption || isHidden
    }"
    @mouseover="isHover = true"
    @mouseleave="isHover = false"
    @click="handleClick"
    :aria-disabled="isDisabled"
    tabindex="-1"
  >
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
import { vOptionProps } from './models'
import useSelectOption from './composables/useSelectOption'
import useSearch from './composables/useSearch'
import useOption from './composables/useOption'
import useRegistration from './composables/useRegistration'
import useUniqueId from '../../composables/useUniqueId'

defineOptions({ name: 'VTagOption' })

const props = defineProps(vOptionProps())
const emit = defineEmits<{ click: [event?: Event] }>()
const { elOption, innerHTML, content, isDisabled, handleClick, selectOption, currentOperator } =
  useSelectOption(props, emit)
const { isSearching, isSearchMatched } = useSearch(props, { innerHTML })
const optionId = useUniqueId('v-tag-option')
const { isHover, isHighlighted, isKeyboardActive, isHidden } = useOption(props, {
  isSearching,
  isSearchMatched,
  selectOption,
  currentOperator,
  elOption
})
const { isDuplicateOption } = useRegistration(props, {
  innerHTML,
  content,
  selectOption,
  isHidden,
  isSearchMatched,
  isDisabled
})
</script>

<style scoped lang="scss">
.v-option {
  padding: 8px 18px;
  height: auto;
  text-align: start;
  cursor: pointer;
  visibility: visible;
  opacity: 1;

  &.title {
    padding-inline-start: 9px;
  }

  &.disabled {
    cursor: default;
    pointer-events: none;
    opacity: 0.45;
  }

  &.divided {
    border-top: 1px solid
      var(--v-tags-multiselect__divider-color, var(--v-tags-multiselect__border-color, #22242626));
  }

  &.hover {
    background: var(--v-tags-multiselect__option-hover-background, #f2f2f2);
    color: var(--v-tags-multiselect__option-hover-color, inherit);
  }

  &.hidden {
    height: 0 !important;
    width: 0 !important;
    padding: 0 !important;
    visibility: hidden;
    opacity: 0;
    transform: scaleY(0);
  }
}
</style>
