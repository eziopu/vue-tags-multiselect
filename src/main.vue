<template>
  <div
    class="v-tags-multiselect"
    tabindex="-1"
    ref="elApp"
    @focus="elAppFocus"
    @keydown="handleKeydown"
    @click="handleAppClick"
    :key="elAppKeyForRerender"
    :style="appStyle"
    :class="{
      active: isActive,
      disabled: disabled,
      loading: loading,
      ['v-tag-' + tagPosition]: isTagPositionVisible
    }"
  >
    <div class="v-tags-multiselect__tags v-overflow-tags" ref="elTags" v-if="isTagPositionVisible">
      <VTag v-for="tag in displayTags" :key="tagKey(tag)" :tag="tag">
        <!-- 只在使用者有給時才往下傳：VTag 依此決定用預設的逗號（與它的間距）還是自訂內容 -->
        <template v-if="$slots['tag-separator']" v-slot:tag-separator>
          <slot name="tag-separator"></slot>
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
        <VTag v-for="tag in displayTags" :key="tagKey(tag)" :tag="tag">
          <template v-if="$slots['tag-separator']" v-slot:tag-separator>
            <slot name="tag-separator"></slot>
          </template>
          <template #tag-value="slotProps">
            <slot name="tag-value" v-bind="slotProps"></slot>
          </template>
        </VTag>
      </div>

      <div class="v-tags-multiselect__main--stashTag" v-if="isPicking">
        <VTag :tag="stashTagGroup" />
      </div>

      <div class="v-tags-multiselect__main--controls" ref="elControls" :style="controlsStyle">
        <!-- 支援 Popover API 時選單進 top layer（不被祖先的 overflow 裁切）；離場動畫結束才離開 top layer -->
        <Transition :name="transition ? 'slide' : ''" @after-leave="closeDropdownLayer">
          <div
            class="v-tags-multiselect__main--dropdowns"
            ref="elDropdownLayer"
            :popover="dropdownLayerPopover"
            v-show="isElDropdownVisible"
            :style="dropdownLayerStyle"
            :class="[
              stashTag.classList,
              dropdownLayerClass,
              {
                loading: loading || dropdownLoading,
                transition: transition,
                stash: isPicking
              }
            ]"
          >
            <!-- loading 遮罩在捲動層外面：選單捲動後仍蓋住看得到的範圍 -->
            <div
              v-show="loading == true || dropdownLoading == true"
              class="v-dropdowns__loading"
              aria-hidden="true"
            >
              <slot name="dropdown-loading">
                <slot name="loading">
                  <PartialLoading></PartialLoading>
                </slot>
              </slot>
            </div>

            <!-- 捲動層：高度上限是 --v-tags-multiselect__dropdown-max-height -->
            <div
              class="v-tags-multiselect__main--dropdowns__list"
              ref="elDropdown"
              :id="listboxId"
              role="listbox"
              :aria-label="ariaLabels.listbox"
              :aria-busy="loading || dropdownLoading"
            >
              <VTagDropdown system>
                <!-- 系統 option：v-tag-option 的 click 事件在滑鼠點擊（含 padding）與鍵盤 Enter（option.click()）都會觸發 -->
                <VTagOption v-if="isUndoOptionVisible" class="undo" @click="flow.undo()">
                  <div>
                    <slot name="option-undo"> <i class="v-option__undo--arrow-left"></i>Undo </slot>
                  </div>
                </VTagOption>
                <VTagOption
                  v-for="operator in pendingOperators"
                  :key="`operator_${operator.value}`"
                  class="operator"
                  @click="flow.pickOperator(operator)"
                >
                  <div v-html="operator.label"></div>
                </VTagOption>
                <VTagOption
                  v-if="isORConjunctionOptionVisible"
                  class="conjunction"
                  @click="flow.chooseOR()"
                >
                  <div>
                    <slot name="option-or">OR</slot>
                  </div>
                </VTagOption>
              </VTagDropdown>

              <DataDropdowns :dropdowns="processedOptions" />

              <SlotHost :host="defaultSlotHost" />
            </div>
          </div>
        </Transition>

        <div class="v-tags-multiselect__main--fill">
          <div v-show="loading == true" class="v-tags-multiselect__main--fill__loading">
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
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="isElDropdownVisible"
            :aria-controls="listboxId"
            :aria-activedescendant="activeDescendant"
            :aria-label="ariaLabels.input"
            :aria-disabled="disabled || undefined"
            @focus="elInputFocus"
            @blur="elInputBlur"
            @input="reopenDropdown"
            :readonly="elInputReadonly"
            :placeholder="elInputPlaceholder"
          />

          <PartialClose
            v-show="isClearableVisible"
            :label="ariaLabels.clear"
            @click="clear"
            class="v-tags-clear"
          />
        </div>
      </div>
    </div>

    <!-- 螢幕閱讀器公告（tag 新增／刪除、值重複）；畫面上看不到。元件只有這一個 live region -->
    <div class="v-tags-multiselect__live" role="status" aria-live="polite" aria-atomic="true">
      {{ announcement }}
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
import DataDropdowns from './components/data-dropdowns.vue'
import SlotHost from './components/slot-host'
import useSlotHost from './composables/useSlotHost'

// composables
import { computed } from 'vue'
import type {
  VTagsMultiselectProps,
  VTagsMultiselectEmits,
  VTagsMultiselectSlots,
  TagsGroupByKeyModel
} from './types'
import { toTagGroup } from './models'
import useLog from './composables/useLog'
import useProcessOptions from './composables/useProcessOptions'
import usePreprocessedData from './composables/usePreprocessedData'
import useTag from './composables/useTag'
import useModelValue from './composables/useModelValue'
import useElInput from './composables/useElInput'
import useApp from './composables/useApp'
import useElDropdown from './composables/useElDropdown'
import useSystemOption from './composables/useSystemOption'
import useFlow from './composables/useFlow'
import useStatus from './composables/useStatus'
import useKeyboard from './composables/useKeyboard'
import useOptionRegistry from './composables/useOptionRegistry'
import useExposeSetTag from './composables/useExposeSetTag'
import useExpose from './composables/useExpose'
import useClearable from './composables/useClearable'
import useAria from './composables/useAria'
import useAnnouncer from './composables/useAnnouncer'
import useSyncTagHtml from './composables/useSyncTagHtml'
import { provideAppContext } from './composables/appContext'

defineOptions({ name: 'VTagsMultiselect' })

// props 的型別只寫在 types.ts 的 VTagsMultiselectProps（同時是對外公開的型別），預設值寫在這裡
const props = withDefaults(defineProps<VTagsMultiselectProps>(), {
  modelValue: undefined,
  groupByKey: false,
  disabled: false,
  loading: false,
  dropdownLoading: false,
  searchable: true,
  transition: true,
  creatable: true,
  clearable: true,
  merge: true,
  keyboard: true,
  conjunction: null,
  deleteIcon: 'always',
  tagPosition: 'inline',
  debugLog: false,
  placeholders: () => ({}),
  placeholder: '',
  ariaLabels: () => ({}),
  options: () => ({})
})

const emit = defineEmits<VTagsMultiselectEmits>()
defineSlots<VTagsMultiselectSlots>()

// ============== Composable chain ==============

const { log, log2, log3 } = useLog(props)

const { dropdownStatus, isAllDropdownDone, isAllDropdownHidden, appIsLock, appIsFinish } =
  usePreprocessedData(props)

const { processedOptions } = useProcessOptions(props, { log })
// default slot（使用端的 dropdown）由 SlotHost 渲染：主元件因自己的狀態重繪時不重跑它
const defaultSlotHost = useSlotHost()

const {
  tags,
  stashTag,
  isEditMode,
  editTagId,
  tagsGroupByKey,
  tagsGroupByTitle,
  updateTag,
  deleteTags,
  clearTags,
  replaceTags,
  setStashTag,
  setTagToTags,
  isDuplicateTag,
  isDuplicateTagByKey
} = useTag(emit, { log, log2, log3 })

// VTag 只收一組：merge 時同 key＋運算子的值合併成一組，沒有 merge 時每個 tag 是只有一個值的一組。
// 兩個放 tag 的位置（輸入框同一列、獨立一列）各自寫一次 VTag 迴圈：main.vue 的 scoped 樣式要套到 VTag，
// VTag 得在這個 template 裡渲染，不能搬到別的元件或 render function
const displayTags = computed<TagsGroupByKeyModel[]>(() =>
  props.merge ? tagsGroupByTitle.value : tags.map(toTagGroup)
)
// 用第一個值的 id 當 key：刪除或重排時，元件不會被拿去顯示別的 tag
const tagKey = (tag: TagsGroupByKeyModel): number => tag.values[0].id

// 選取中的暫存 tag：只有標題（與運算子），沒有值
const stashTagGroup = computed(() => toTagGroup(stashTag))

// option 註冊表：v-model 組 tag 時要找 option 的內容，所以放在 useModelValue 之前
const { registerOption, findOptionContent, selectOption, findTitleOption } = useOptionRegistry()

const { hasModelValue } = useModelValue(props, emit, {
  tags,
  tagsGroupByKey,
  replaceTags,
  dropdownStatus,
  findOptionContent,
  log
})

useSyncTagHtml({ tags, stashTag, dropdownStatus })

const { placeholders, elInput, elInputValue, elInputReadonly, elInputPlaceholder } = useElInput(
  props,
  emit,
  {
    tags,
    stashTag,
    appIsLock,
    appIsFinish,
    isAllDropdownDone
  }
)

const {
  elApp,
  elControls,
  elTags,
  isActive,
  isEnable,
  conjunction: appConjunction,
  isORChosen,
  keydown,
  tabindex,
  isTagPositionVisible,
  init,
  elInputFocus,
  elInputBlur,
  appEnable,
  refocus,
  elAppFocus,
  isActiveElementContainApp
} = useApp(props, emit, { elInput, editTagId, elInputValue, log, log2, log3, setStashTag })

// 選取流程：目前在哪一步（phase）與步驟之間的轉換
const flow = useFlow({
  tags,
  stashTag,
  editTagId,
  setStashTag,
  setTagToTags,
  updateTag,
  isORChosen,
  init,
  refocus,
  appEnable,
  elInputValue,
  dropdownStatus,
  log
})
const { isPicking } = flow

const { isUndoOptionVisible, isORConjunctionOptionVisible, pendingOperators } = useSystemOption({
  tagsGroupByTitle,
  tagsGroupByKey,
  stashTag,
  conjunction: appConjunction,
  isORChosen,
  phase: flow.phase,
  isPicking,
  dropdownStatus,
  isAllDropdownDone
})

const {
  elDropdown,
  elDropdownLayer,
  dropdownLayerStyle,
  dropdownLayerClass,
  dropdownLayerPopover,
  controlsStyle,
  appStyle,
  closeDropdownLayer,
  isElDropdownVisible,
  dismissDropdown,
  reopenDropdown
} = useElDropdown(props, emit, {
  isActive,
  elInputValue,
  editTagId,
  stashTag,
  dropdownStatus,
  isAllDropdownDone,
  isAllDropdownHidden,
  isUndoOptionVisible,
  isORConjunctionOptionVisible,
  elApp,
  elControls
})

// 點元件任何地方：恢復可操作，並重新打開 Esc 關掉的選單。寫成函式：多個陳述式寫在 template 裡，
// prettier（semi: false）會拆成沒有分號的多行，Vue 的 template 編譯器解析不了
const handleAppClick = (): void => {
  isEnable.value = true
  reopenDropdown()
}

useStatus(props, emit, {
  elInputValue,
  isEditMode,
  isElDropdownVisible,
  appIsFinish,
  isAllDropdownDone,
  log
})

const { handleKeydown, keyboardActiveOption } = useKeyboard(props, {
  flow,
  refocus,
  elApp,
  tags,
  isORChosen,
  keydown,
  elInputValue,
  stashTag,
  setTagToTags,
  selectOption,
  elDropdown,
  elTags,
  appIsLock,
  deleteTags,
  log,
  init,
  editTagId,
  isElDropdownVisible,
  dismissDropdown,
  reopenDropdown
})

const { listboxId, ariaLabels, activeDescendant } = useAria(props, { keyboardActiveOption })

const { announce, announcement } = useAnnouncer({ tags, isActive, ariaLabels })

const { isClearableVisible, clear } = useClearable(props, emit, {
  appIsLock,
  clearTags,
  tagsGroupByTitle,
  elInputValue,
  isEditMode,
  init,
  log
})

const { pushTag } = useExposeSetTag(props, {
  appIsLock,
  dropdownStatus,
  tags,
  isEditMode,
  stashTag,
  refocus,
  finishTag: flow.finishTag,
  updateTag,
  isDuplicateTag,
  setStashTag,
  setTagToTags,
  selectOption,
  findTitleOption,
  log,
  log3
})

const { elAppKeyForRerender, exposed } = useExpose({
  init,
  isActive,
  elAppFocus,
  isActiveElementContainApp,
  elInputValue,
  clearTags,
  pushTag
})
defineExpose(exposed)

// 給子元件（dropdown、option、tag）的唯一 context：讀得到的狀態與能呼叫的動作都列在這裡
provideAppContext({
  props,
  state: {
    tags,
    stashTag,
    editTagId,
    phase: flow.phase,
    conjunction: appConjunction,
    isORChosen,
    keydown,
    inputValue: elInputValue,
    isEnable,
    isLock: appIsLock,
    hasModelValue,
    placeholders,
    ariaLabels,
    isUndoOptionVisible,
    isORConjunctionOptionVisible,
    keyboardActiveOption
  },
  dropdownStatus,
  actions: {
    applyOptionTag: flow.applyOptionTag,
    isApplyingOptionToEdit: flow.isApplyingOptionToEdit,
    startEdit: flow.startEdit,
    updateTag,
    deleteTags,
    isDuplicateTag,
    isDuplicateTagByKey,
    refocus: () => refocus(),
    blur: elInputBlur,
    deactivate: () => {
      isActive.value = false
    },
    isFocusInside: isActiveElementContainApp,
    handleKeydown,
    registerOption,
    findOptionContent,
    selectOption,
    announce
  },
  logger: { log, log2, log3 }
})
</script>

<style lang="scss">
// 瀏覽器給 [popover] 的 margin／padding 歸零。用 :where() 讓 specificity 為 0：使用端替選單設的 padding 照樣生效
:where(.v-tags-multiselect__main--dropdowns) {
  margin: 0;
  padding: 0;
}

.v-tags-multiselect {
  .v-tags-multiselect__main--dropdowns .v-hidden-in-dropdown {
    display: none;
  }

  .v-tags-multiselect__tags .v-hidden-in-tag,
  .v-tags-multiselect__main--stashTag .v-hidden-in-tag {
    display: none;
  }

  // 就地編輯 tag 時選單接在這個值下方（anchor 名稱由元件經 CSS 變數給，整頁唯一）。
  // 這個元素在子元件裡，scoped 樣式選不到，所以放在這裡
  .v-tags-multiselect__tags .v-tag.editing .v-tag__value.editing {
    anchor-name: var(--v-tags-multiselect--edit-anchor, none);
  }
}
</style>

<style scoped lang="scss">
/*
  樣式變數（都有預設值，不放 :root；在元件或任何祖先元素上設定即可覆寫）：
  --v-tags-multiselect__tag-spacing              tag 之間與外框的間距（3px）
  --v-tags-multiselect__border-color             外框、選單框（#22242626）
  --v-tags-multiselect__divider-color            選單裡 divided 的分隔線（預設同 border-color）
  --v-tags-multiselect__background               輸入框外框的背景（transparent）
  --v-tags-multiselect__color                    輸入框外框與輸入文字的顏色（inherit）
  --v-tags-multiselect__dropdown-background      下拉選單背景（white）
  --v-tags-multiselect__dropdown-color           下拉選單文字（inherit）
  --v-tags-multiselect__dropdown-max-height      下拉選單最高高度，超過就捲動（300px）
  --v-tags-multiselect__dropdown-loading-background  選單 loading 遮罩（#f2f2f2a1）
  --v-tags-multiselect__option-hover-background  滑鼠或鍵盤選到的 option 背景（#f2f2f2）
  --v-tags-multiselect__option-hover-color       滑鼠或鍵盤選到的 option 文字（inherit）
  --v-tags-multiselect__tag-background           tag 背景（值的部分，#ebebeb）
  --v-tags-multiselect__tag-color                tag 文字（inherit）
  --v-tags-multiselect__tag-title-background     tag 標題背景（#d8d8d8）
  --v-tags-multiselect__tag-title-color          tag 標題文字（CanvasText）
  --v-tags-multiselect__tag-operator-background  tag 運算子背景（#e4e4e4）
  --v-tags-multiselect__tag-operator-color       tag 運算子文字（inherit）
  --v-tags-multiselect__icon-color               刪除與清除鈕的叉叉（#a2a2a2）
  --v-tags-multiselect__loading-color            loading 圖示轉動的部分（#c8c8c8）
  --v-tags-multiselect__loading-track-color      loading 圖示的底圈（#ebebeb）
  --v-tags-multiselect__error-color              編輯 tag 的值重複時的提示（red）
*/
.v-tags-multiselect {
  // tag spacing
  .v-tags-multiselect__main {
    padding-inline-start: var(--v-tags-multiselect__tag-spacing, 3px);
    padding-bottom: var(--v-tags-multiselect__tag-spacing, 3px);
    &.emptyTag {
      padding-top: var(--v-tags-multiselect__tag-spacing, 3px);
    }
    &:not(.emptyTag) .v-tags-multiselect__main--controls {
      margin-top: var(--v-tags-multiselect__tag-spacing, 3px);
    }
  }

  .v-tags-multiselect__tags:not(.v-overflow-tags) .v-tag,
  .v-tags-multiselect__main--stashTag .v-tag {
    margin-top: var(--v-tags-multiselect__tag-spacing, 3px);
    margin-inline-end: var(--v-tags-multiselect__tag-spacing, 3px);
  }

  .v-tags-multiselect__tags:not(.v-overflow-tags):not(:empty) {
    display: contents;
  }

  .v-tags-multiselect__tags.v-overflow-tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--v-tags-multiselect__tag-spacing, 3px);
  }

  .v-tags-multiselect__main {
    display: flex;
    flex-wrap: wrap;
    position: relative;
    border: 1px solid var(--v-tags-multiselect__border-color, #22242626);
    background-color: var(--v-tags-multiselect__background, transparent);
    color: var(--v-tags-multiselect__color, inherit);
    text-align: start;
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
  &.loading .v-tags-multiselect__main,
  &.loading .v-tags-clear {
    cursor: wait !important;
  }

  &.v-tag-bottom {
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
    margin-inline-start: 4.8px !important;
    color: inherit;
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
    border: 1px solid var(--v-tags-multiselect__border-color, #22242626);
    background-color: var(--v-tags-multiselect__dropdown-background, white);
    color: var(--v-tags-multiselect__dropdown-color, inherit);
    overflow: hidden;
    z-index: 11;
    top: 90%;
    // 寬度上限是輸入框那一列；--v-tags-multiselect__input-width 由元件設定，使用端可拿來設 min-width／width
    max-width: var(--v-tags-multiselect__input-width, none);

    // 進 top layer（Popover API）：換掉瀏覽器 [popover] 的置中；位置由下面的 anchor 規則或 JS 決定
    &:popover-open {
      position: fixed;
      inset: auto;
    }

    // 接在 anchor（輸入框那一列或編輯中的 tag 值）的下方、起點對齊；放不下時翻到上方或改成終點對齊
    @supports (top: anchor(bottom)) and (position-try-fallbacks: flip-block) {
      &.anchored:popover-open {
        top: anchor(bottom);
        inset-inline-start: anchor(self-start);
        position-try-fallbacks:
          flip-block,
          flip-inline,
          flip-block flip-inline;
      }
    }

    &.loading {
      cursor: wait !important;
    }

    &:empty {
      display: none;
      border: none !important;
    }

    // 只有展開收合（.slide 的 scaleY）做動畫：位置（top／left、anchor）要立刻跟上捲動
    &.transition {
      transform-origin: top;
      @media (prefers-reduced-motion: no-preference) {
        transition: transform 0.3s ease-in-out;
      }
    }

    // 選項多時在這一層捲動，不把整個選單拉長；overscroll-behavior 讓捲到底時不帶動頁面
    .v-tags-multiselect__main--dropdowns__list {
      max-height: var(--v-tags-multiselect__dropdown-max-height, 300px);
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .v-dropdowns__loading {
      display: flex;
      align-items: center;
      justify-content: center;
      position: absolute;
      width: 100%;
      height: 100%;
      background: var(--v-tags-multiselect__dropdown-loading-background, #f2f2f2a1);
      z-index: 1;
    }
  }

  .v-option__undo--arrow-left {
    border: solid currentColor;
    border-width: 0 3px 3px 0;
    display: inline-block;
    padding: 4px;
    transform: rotate(135deg);

    &:dir(rtl) {
      transform: rotate(-45deg);
    }
  }

  .v-tags-clear {
    cursor: pointer;
    padding-inline-end: 3px;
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

  // 只給螢幕閱讀器：畫面上看不到、但留在無障礙樹裡
  .v-tags-multiselect__live {
    position: absolute;
    clip-path: inset(50%);
    overflow: hidden;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    white-space: nowrap;
  }

  /* 隱藏 Chromium／Safari 內建的搜尋清除鈕（元件有自己的清除鈕） */
  input[type='search']::-webkit-search-decoration,
  input[type='search']::-webkit-search-cancel-button,
  input[type='search']::-webkit-search-results-button,
  input[type='search']::-webkit-search-results-decoration {
    display: none;
  }
}
</style>
