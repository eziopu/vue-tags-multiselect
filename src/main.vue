<template>
  <div
    class="v-tags-multiselect"
    hidefocus="true"
    :tabindex="tabindex"
    ref="elApp"
    @focus="elAppFocus"
    @keydown="handleKeydown"
    @click="isEnable = true"
    :key="elAppKeyForRerender"
    :class="{
      active: isActive,
      disabled: disabled,
      loading: loading,
      ['v-tag-' + tagPosition]: isTagPositionVisible
    }"
  >
    <div class="v-tags-multiselect__tags v-overflow-tags" ref="elTags" v-if="isTagPositionVisible">
      <VTag
        v-for="tag in displayTags"
        :key="tagKey(tag)"
        :tag="tag"
      >
        <template v-slot:tag-conjunction>
          <slot name="tag-conjunction"></slot>
        </template>
        <template #tag-value="slotProps">
          <slot name="tag-value" v-bind="slotProps"></slot>
        </template>
      </VTag>
    </div>

    <div
      class="v-tags-multiselect__main"
      :class="{
        emptyTag: isTagPositionVisible
          ? stashTag.key == null
          : tagsGroupByTitle.length == 0 && stashTag.key == null
      }"
    >
      <div
        class="v-tags-multiselect__main--tags v-tags-multiselect__tags"
        ref="elTags"
        v-if="!isTagPositionVisible"
      >
        <VTag
          v-for="tag in displayTags"
          :key="tagKey(tag)"
          :tag="tag"
        >
          <template v-slot:tag-conjunction>
            <slot name="tag-conjunction"></slot>
          </template>
          <template #tag-value="slotProps">
            <slot name="tag-value" v-bind="slotProps"></slot>
          </template>
        </VTag>
      </div>

      <div
        class="v-tags-multiselect__main--stashTag"
        ref="elStashTag"
        v-if="stashTag.key != null && isEditMode == false"
      >
        <VTag :tag="stashTag"> </VTag>
      </div>

      <div class="v-tags-multiselect__main--controls" ref="elControls">
        <Transition :name="transition ? 'slide' : ''">
          <div
            class="v-tags-multiselect__main--dropdowns"
            v-show="isElDropdownVisible"
            ref="elDropdown"
            :style="elDropdownStyle"
            :class="[
              stashTag.classList,
              {
                loading: loading || dropdownLoading,
                transition: transition,
                stash: stashTag.key != null && isEditMode == false
              }
            ]"
          >
            <div
              v-show="loading == true || dropdownLoading == true"
              class="v-dropdowns__loading"
              :tabindex="-1"
            >
              <slot name="dropdown-loading">
                <slot name="loading">
                  <PartialLoading></PartialLoading>
                </slot>
              </slot>
            </div>

            <VTagDropdown system>
              <VTagOption v-if="isUndoOptionVisible" class="undo">
                <!-- :divided="optionDisplayCount != 0" -->
                <div @click="elOptionUndo()">
                  <slot name="option-undo"> <i class="v-option__undo--arrow-left"></i>Undo </slot>
                </div>
              </VTagOption>
              <!-- 運算子：v-tag-option 的 click 事件在滑鼠點擊與鍵盤 Enter（option.click()）都會觸發 -->
              <VTagOption
                v-for="operator in pendingOperators"
                :key="`operator_${operator.value}`"
                class="operator"
                @click="selectOperator(operator)"
              >
                <div v-html="operator.label"></div>
              </VTagOption>
              <VTagOption v-if="isORConjunctionOptionVisible" class="conjunction">
                <!-- :divided="haveOptionCanSelect" -->
                <div @click="elOptionORConjunction()">
                  <slot name="option-OR-conjunction">OR</slot>
                </div>
              </VTagOption>
            </VTagDropdown>

            <VTagDropdown
              v-for="(dropdown, key) in processedOptions"
              class="data-dropdown"
              :key="`data_${key}_${dropdown.value}`"
              :disabled="dropdown.disabled"
              :divided="dropdown.divided"
              :displayAll="dropdown.displayAll"
              :hidden="dropdown.hidden"
              :custom="dropdown.custom"
              :value="dropdown.value"
              :operators="dropdown.operators"
              :class="dropdown.class"
            >
              <VTagOption
                v-for="(option, value_key) in dropdown.values"
                class="data-option"
                :key="`data_${value_key}_${option.value}`"
                :title="option.title"
                :displayValue="option.displayValue"
                :disabled="option.disabled"
                :divided="option.divided"
                :selected="option.selected"
                :value="option.value"
                :class="option.class"
              >
                <div v-html="option.element"></div>
              </VTagOption>
            </VTagDropdown>

            <slot></slot>
          </div>
        </Transition>

        <div class="v-tags-multiselect__main--fill">
          <div
            v-show="loading == true"
            class="v-tags-multiselect__main--fill__loading"
            ref="loading"
          >
            <slot name="loading">
              <PartialLoading></PartialLoading>
            </slot>
          </div>

          <input
            v-model="elInputValue"
            ref="elInput"
            autocomplete="off"
            :tabindex="tabindex"
            type="search"
            @focus="elInputFocus"
            @blur="elInputBlur"
            :maxlength="elInputMaxlength"
            :placeholder="elInputPlaceholder"
          />

          <PartialClose v-show="isClearableVisible" @click="clear" class="v-tags-clear">
          </PartialClose>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// components
import VTag from './components/tag/main.vue'
import PartialLoading from './components/partial/loading.vue'
import PartialClose from './components/partial/close.vue'
import VTagDropdown from './components/slots/v-dropdown.vue'
import VTagOption from './components/slots/v-option.vue'

// composables
import { computed } from 'vue'
import type { PropType } from 'vue'
import type { PlaceholdersModel, OptionsInput, ModelValue, VTagsMultiselectEmits, TagModel, TagsGroupByKeyModel } from './types'
import useLog from './composables/useLog'
import useProcessOptions from './composables/useProcessOptions'
import usePreprocessedData from './composables/usePreprocessedData'
import useTag from './composables/useTag'
import useModelValue from './composables/useModelValue'
import useElInput from './composables/useElInput'
import useApp from './composables/useApp'
import useElDropdown from './composables/useElDropdown'
import useSystemOption from './composables/useSystemOption'
import useStatus from './composables/useStatus'
import useKeyboard from './composables/useKeyboard'
import useOptionRegistry from './composables/useOptionRegistry'
import useExposeSetTag from './composables/useExposeSetTag'
import useExpose from './composables/useExpose'
import useClearable from './composables/useClearable'

defineOptions({ name: 'v-tags-multiselect' })

const props = defineProps({
  modelValue: { type: [Array, Object] as PropType<ModelValue>, default: undefined },
  groupByKey: { type: Boolean as PropType<boolean>, default: false },
  disabled: { type: Boolean as PropType<boolean>, default: false },
  loading: { type: Boolean as PropType<boolean>, default: false },
  dropdownLoading: { type: Boolean as PropType<boolean>, default: false },
  search: { type: Boolean as PropType<boolean>, default: true },
  transition: { type: Boolean as PropType<boolean>, default: true },
  create: { type: Boolean as PropType<boolean>, default: true },
  clearable: { type: Boolean as PropType<boolean>, default: true },
  merge: { type: Boolean as PropType<boolean>, default: true },
  keyboard: { type: Boolean as PropType<boolean>, default: true },
  conjunction: { type: String as PropType<string>, default: '' },
  deleteIcon: { type: String as PropType<string>, default: 'always' },
  tagPosition: { type: String as PropType<string>, default: '' },
  debugLog: { type: Boolean as PropType<boolean>, default: false },
  placeholders: { type: Object as PropType<Partial<PlaceholdersModel>>, default: () => ({}) },
  placeholder: { type: String as PropType<string>, default: '' },
  options: { type: [Object, Array] as PropType<OptionsInput>, default: () => ({}) },
})

const emit = defineEmits<VTagsMultiselectEmits>()

// ============== Composable chain ==============

const { log, log2, log3 } = useLog(props)

const { dropdownStatus, isAllDropdownIsDown, isAllDropdownIsHidden, isPassTagInputBlur, appIsLock, appIsFinish } = usePreprocessedData(props)

const { processedOptions } = useProcessOptions(props, { log })

const { tags, stashTag, isEditMode, editTagId, tagsGroupByKey, tagsGroupByTitle, updateTag, deleteTags, setStashTag, setTagToTags, isDuplicateTag } = useTag(emit, { log, log2, log3 })

// merge 時同 key＋運算子的值合併成一個 tag
const displayTags = computed<(TagModel | TagsGroupByKeyModel)[]>(() => (props.merge ? tagsGroupByTitle.value : tags))
// 用 tag 的 id 當 key（合併後用第一個值的 id）：刪除或重排時，元件不會被拿去顯示別的 tag
const tagKey = (tag: TagModel | TagsGroupByKeyModel): number => ('values' in tag ? tag.values[0].id : tag.id)

useModelValue(props, emit, { tags, tagsGroupByKey, setTagToTags, editTagId, dropdownStatus, log })

const { elInput, elInputValue, elInputMaxlength, elInputPlaceholder } = useElInput(props, emit, { tags, stashTag, appIsLock, appIsFinish, isAllDropdownIsDown })

const { elApp, elControls, elTags, isActive, isEnable, focusReInit, conjunction: appConjunction, keydown, tabindex, isTagPositionVisible, init, elInputFocus, elInputBlur, focusApp, elAppFocus, isActiveElementContainApp } = useApp(props, emit, { elInput, editTagId, elInputValue, log, log2, log3, setStashTag })

const { isUndoOptionVisible, isORConjunctionOptionVisible, elOptionUndo, elOptionORConjunction, pendingOperators, selectOperator } = useSystemOption({ tagsGroupByTitle, stashTag, focusReInit, elInputValue, conjunction: appConjunction, dropdownStatus, isEditMode, tagsGroupByKey, isAllDropdownIsDown, setStashTag, elAppFocus, log })

const { elDropdown, elDropdownStyle, isElDropdownVisible } = useElDropdown(props, emit, { isActive, editTagId, stashTag, dropdownStatus, isAllDropdownIsDown, isAllDropdownIsHidden, isUndoOptionVisible, isORConjunctionOptionVisible, elApp, elControls })

useStatus(props, emit, { elInputValue, isEditMode, isElDropdownVisible, appIsFinish, isAllDropdownIsDown, log })

const { handleKeydown } = useKeyboard(props, { focusApp, tags, tagsGroupByTitle, conjunction: appConjunction, keydown, elInputValue, isEditMode, stashTag, setTagToTags, elDropdown, elTags, appIsLock, setStashTag, deleteTags, isDuplicateTag, log, init, isPassTagInputBlur, isActiveElementContainApp, focusReInit, editTagId, isUndoOptionVisible, isORConjunctionOptionVisible, elOptionUndo, elOptionORConjunction })

const { isClearableVisible, clear } = useClearable(props, emit, { tags, tagsGroupByTitle, elInputValue, isEditMode, init, log })

const { selectOption, findTitleOption } = useOptionRegistry()

const { pushTag } = useExposeSetTag(props, { appIsLock, dropdownStatus, isEditMode, stashTag, focusApp, updateTag, isDuplicateTag, setStashTag, setTagToTags, tagsGroupByKey, selectOption, findTitleOption, log, log3 })

const { elAppKeyForRerender, exposed } = useExpose({ init, isActive, elInputValue, tags, pushTag })
defineExpose(exposed)
</script>

<style>
:root {
  --v-tags-multiselect__tag-spacing: 3px;
}
</style>

<style lang="scss">
.v-tags-multiselect {
  .v-tags-multiselect__main--dropdowns .v-hidden-in-dropdown {
    display: none;
  }

  .v-tags-multiselect__tags .v-hidden-in-tag,
  .v-tags-multiselect__main--stashTag .v-hidden-in-tag {
    display: none;
  }
}
</style>

<style scoped lang="scss">
.v-tags-multiselect {
  // tag spacing
  .v-tags-multiselect__main {
    padding-left: var(--v-tags-multiselect__tag-spacing);
    padding-bottom: var(--v-tags-multiselect__tag-spacing);
    &.emptyTag {
      padding-top: var(--v-tags-multiselect__tag-spacing);
    }
    &:not(.emptyTag) .v-tags-multiselect__main--controls {
      margin-top: var(--v-tags-multiselect__tag-spacing);
    }
  }

  .v-tags-multiselect__tags:not(.v-overflow-tags) .v-tag,
  .v-tags-multiselect__main--stashTag .v-tag {
    margin-top: var(--v-tags-multiselect__tag-spacing);
    margin-right: var(--v-tags-multiselect__tag-spacing);
  }

  .v-tags-multiselect__tags:not(.v-overflow-tags):not(:empty) {
    display: contents;
  }

  .v-tags-multiselect__tags.v-overflow-tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--v-tags-multiselect__tag-spacing);
  }

  .v-tags-multiselect__main {
    display: flex;
    flex-wrap: wrap;
    position: relative;
    border: 1px solid #22242626;
    text-align: left;
    cursor: text;
    min-width: 0;
    min-height: 24px;
  }

  &.disabled,
  &.disabled input,
  &.disabled .v-tags-clear {
    cursor: not-allowed !important;
  }

  &.loading,
  &.loading input,
  &.loading .v-tags-multiselect__main {
    cursor: wait !important;
  }

  &[class*='v-tag-bottom'] {
    display: flex;
    flex-direction: column-reverse;
  }

  .v-tags-multiselect__main--controls {
    & {
      display: flex;
      align-items: center;
      position: relative;
      width: 100%;
      flex: 1;
    }

    .v-tags-multiselect__main--fill {
      flex-grow: 1;
      display: flex;
      align-items: center;
    }
  }

  &.v-tag-top .v-overflow-tags {
    padding-bottom: 3px;
  }

  &.v-tag-bottom .v-overflow-tags {
    padding-top: 3px;
  }

  input {
    position: static;
    padding: 0;
    margin-left: 4.8px !important;
    cursor: text;
    background: none transparent !important;
    border: none !important;
    box-shadow: none !important;
    overflow: visible;
    width: 100%;
    min-width: 120px;
    min-height: 20px;

    &:focus {
      outline: none;
    }
  }

  .v-tags-multiselect__main--dropdowns {
    position: absolute;
    border: 1px solid #22242626;
    background-color: white;
    overflow: hidden;
    z-index: 11;
    top: 90%;

    &.loading {
      cursor: wait !important;
    }

    &:empty {
      display: none;
      border: none !important;
    }

    &.transition {
      transition: all 0.3s ease-in-out;
      transform-origin: top;
    }

    .v-dropdowns__loading {
      display: flex;
      align-items: center;
      justify-content: center;
      position: absolute;
      width: 100%;
      height: 100%;
      background: #f2f2f2a1;
      z-index: 1;
    }
  }

  .v-option__undo--arrow-left {
    border: solid black;
    border-width: 0 3px 3px 0;
    display: inline-block;
    padding: 4px;
    transform: rotate(135deg);
    -webkit-transform: rotate(135deg);
  }

  .v-tags-clear {
    cursor: pointer;
    padding-right: 3px;
    transform: scale(0.8);
  }

  .loading:not(.v-tags-multiselect):not(.v-tags-multiselect__main--dropdowns) {
    display: flex;
    align-items: center;
  }

  .slide-enter-from,
  .slide-leave-to {
    transform: scaleY(0);
  }

  /* clears the ‘X’ from Internet Explorer */
  input[type='search']::-ms-clear {
    display: none;
    width: 0;
    height: 0;
  }
  input[type='search']::-ms-reveal {
    display: none;
    width: 0;
    height: 0;
  }
  /* clears the ‘X’ from Chrome */
  input[type='search']::-webkit-search-decoration,
  input[type='search']::-webkit-search-cancel-button,
  input[type='search']::-webkit-search-results-button,
  input[type='search']::-webkit-search-results-decoration {
    display: none;
  }
}
</style>
