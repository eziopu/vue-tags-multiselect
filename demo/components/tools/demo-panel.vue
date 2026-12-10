<script>
export default {
  name: 'DemoPanel'
}
</script>

<script setup>
import { computed, nextTick, ref, useId, useSlots, watch } from 'vue'
import { toJsLines } from './code-block/code.js'

const props = defineProps({
  /** 示範元件的 v-model：有給（不是 undefined）才有「v-model」分頁 */
  result: {
    default: undefined
  },
  /** 其他輸出（例如由 v-model 組出的請求、網址），每個一個分頁：{ label, value } */
  outputs: {
    type: Array,
    default: () => []
  },
  /** 分頁列右邊放重新整理鈕，點了送出 refresh */
  refreshable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['refresh'])
const slots = useSlots()

const outputTabs = computed(() => [
  ...(props.result !== undefined ? [{ id: 'v-model', label: 'v-model', value: props.result }] : []),
  ...props.outputs.map((output) => ({ id: `output:${output.label}`, ...output }))
])

// 使用者點的分頁；null 時：有輸出就顯示第一個輸出，只有程式碼時收起來（和以前的 < / > 按鈕一樣，要看才打開）
const active = ref(null)

const current = computed(() => {
  if (active.value == 'code') return 'code'
  return outputTabs.value.find((tab) => tab.id == active.value)?.id ?? outputTabs.value[0]?.id ?? null
})

const currentOutput = computed(() => outputTabs.value.find((tab) => tab.id == current.value) ?? null)

// 有輸出時是分頁（WAI-ARIA tabs）；只有程式碼時「Code」是展開／收起的按鈕
const isTabs = computed(() => outputTabs.value.length > 0)

const select = (id) => {
  // 只有程式碼可看時，再點一次「Code」收起來
  active.value = id == 'code' && current.value == 'code' && !isTabs.value ? null : id
}

const uid = useId()
const panelId = `${uid}-panel`
const tabId = (id) => `${uid}-tab-${id}`

// 分頁之間用左右鍵切換（選到就顯示）
const elTabs = ref(null)
const onTabsKeydown = (event) => {
  if (!isTabs.value || (event.key != 'ArrowLeft' && event.key != 'ArrowRight')) return
  event.preventDefault()
  const ids = [...outputTabs.value.map((tab) => tab.id), ...(slots.code ? ['code'] : [])]
  const next = ids[(ids.indexOf(current.value) + (event.key == 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]
  select(next)
  elTabs.value?.querySelector(`[data-tab="${next}"]`)?.focus()
}

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** 分頁標籤上的數量：陣列是項目數，物件（groupByKey）是值的總數；不是陣列／物件時不顯示 */
const countOf = (value) => {
  if (Array.isArray(value)) return value.length
  if (isPlainObject(value)) {
    return Object.values(value).reduce((sum, item) => sum + (Array.isArray(item) ? item.length : 1), 0)
  }
  return null
}

const isEmpty = (value) => countOf(value) === 0 || value === ''

// 字串（例如網址）原樣顯示、不上色；其他寫成 JS 字面值
const formatted = computed(() => {
  const value = currentOutput.value?.value
  return typeof value === 'string' ? value : toJsLines(value)
})
const lang = computed(() => (typeof currentOutput.value?.value === 'string' ? 'text' : 'javascript'))

// 新的 tag 加在最後：內容改變時捲到底，看得到剛加的那一行
const elOutput = ref(null)
watch(formatted, async () => {
  await nextTick()
  const pre = elOutput.value?.querySelector('pre')
  if (pre) pre.scrollTop = pre.scrollHeight
})
</script>

<template>
  <div v-if="outputTabs.length > 0 || $slots.code" class="demo-panel">
    <div class="demo-panel__bar">
      <div
        ref="elTabs"
        class="demo-panel__tabs"
        :role="isTabs ? 'tablist' : undefined"
        @keydown="onTabsKeydown"
      >
        <button
          v-for="tab in outputTabs"
          :id="tabId(tab.id)"
          :key="tab.id"
          :data-tab="tab.id"
          type="button"
          role="tab"
          class="demo-panel__tab"
          :class="{ active: current == tab.id }"
          :aria-selected="current == tab.id"
          :aria-controls="panelId"
          :tabindex="current == tab.id ? 0 : -1"
          @click="select(tab.id)"
        >
          {{ tab.label }}
          <span v-if="countOf(tab.value) != null" class="demo-panel__count">({{ countOf(tab.value) }})</span>
        </button>
        <button
          v-if="$slots.code"
          :id="tabId('code')"
          data-tab="code"
          type="button"
          class="demo-panel__tab"
          :class="{ active: current == 'code' }"
          :role="isTabs ? 'tab' : undefined"
          :aria-selected="isTabs ? current == 'code' : undefined"
          :aria-expanded="isTabs ? undefined : current == 'code'"
          :aria-controls="panelId"
          :tabindex="isTabs && current != 'code' ? -1 : 0"
          @click="select('code')"
        >
          &lt;/&gt; Code
        </button>
      </div>
      <button
        v-if="refreshable"
        type="button"
        class="demo-panel__refresh"
        :title="$t('ui.demoPanel.refresh')"
        :aria-label="$t('ui.demoPanel.refresh')"
        @click="emit('refresh')"
      >
        <i class="fa fa-refresh" aria-hidden="true"></i>
      </button>
    </div>

    <div
      v-if="currentOutput"
      :id="panelId"
      ref="elOutput"
      class="demo-panel__output"
      role="tabpanel"
      :aria-labelledby="tabId(currentOutput.id)"
    >
      <CodeBlock :code="formatted" :lang="lang" />
      <span v-if="isEmpty(currentOutput.value)" class="demo-panel__hint">
        {{ $t('ui.demoPanel.empty') }}
      </span>
    </div>
    <!-- v-if：程式碼打開時才產生與上色 -->
    <div
      v-else-if="current == 'code' && $slots.code"
      :id="panelId"
      class="demo-panel__code"
      :role="isTabs ? 'tabpanel' : undefined"
      :aria-labelledby="isTabs ? tabId('code') : undefined"
    >
      <slot name="code"></slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
.demo-panel {
  margin-top: 8px;
  border: 1px solid var(--background-color-tertiary);
  border-radius: 4px;
  overflow: hidden;
}

.demo-panel__bar,
.demo-panel__tabs {
  display: flex;
  align-items: center;
  gap: 2px;
}

.demo-panel__bar {
  justify-content: space-between;
  padding: 0 6px;
  background: var(--background-color-secondary);
  font-family: system-ui, sans-serif;
  font-size: 13px;
}

// UI 框架（Bootstrap、Semantic UI）會替 button 加樣式，這裡全部自己指定
.demo-panel__tab,
.demo-panel__refresh {
  appearance: none;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  font: inherit;
  line-height: 1.5;
  color: var(--text-color-primary-secondary);
  cursor: pointer;
}

.demo-panel__tab {
  padding: 6px 12px 4px;
  border-bottom: 2px solid transparent;

  &:hover {
    color: var(--text-color-primary);
  }

  &.active {
    color: var(--text-color-primary);
    border-bottom-color: #42b883;
    font-weight: 600;
  }
}

.demo-panel__count {
  font-weight: normal;
  opacity: 0.7;
}

.demo-panel__refresh {
  padding: 6px 8px;

  &:hover {
    color: var(--text-color-primary);
  }
}

// 面板裡的 CodeBlock 貼齊邊框；多段程式碼之間一條分隔線
.demo-panel__output,
.demo-panel__code {
  :deep(.code-block pre) {
    margin: 0;
    border-radius: 0;
  }
}

.demo-panel__code :deep(.code-block + .code-block) {
  border-top: 1px solid #4a4a4a;
}

.demo-panel__output {
  position: relative;

  // 結果很長時在面板裡捲動，不把頁面拉長
  :deep(.code-block pre) {
    max-height: 16em;
    overflow: auto;
  }
}

.demo-panel__hint {
  position: absolute;
  top: 50%;
  right: 16px;
  transform: translateY(-50%);
  color: #9a9a9a;
  font-size: 12px;
  pointer-events: none;
}
</style>
