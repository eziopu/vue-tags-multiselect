import { computed, watch, onMounted, nextTick } from 'vue'
import type { AppEmit, AppProps, ModelValue, TagModel, TagToken } from '../types'
import { DEFAULT_OPERATOR } from '../models'
import type { UseModelValueDeps } from './types'

/**
 * v-model 的輸出與雙向綁定。
 * - 預設輸出 tag 陣列（TagToken[]），`groupByKey` 開啟時輸出 1.x 的 `{ key: values[] }`
 * - 外部設值時依 dropdown 的 option 組出與點選相同的 tag；對不到 option 時，
 *   dropdown 有開 custom 就收下（純文字），否則丟棄並在 debugLog 警告
 */
export default function useModelValue(props: Readonly<AppProps>, emit: AppEmit, dep: UseModelValueDeps) {
  const { tags, tagsGroupByKey, dropdownStatus } = dep

  const warn = (message: string) => dep.log('v-model', message, 'warning')

  // ============== OUTPUT ==============

  const toToken = (tag: TagModel): TagToken => {
    const token: TagToken = {
      key: tag.key,
      operator: tag.operator ?? DEFAULT_OPERATOR,
      value: tag.value ?? '',
    }
    // 從 option 選出來的 tag 一定有 valueElm（option 的 innerHTML）；沒有代表是使用者自己輸入的
    if (tag.valueElm == null) {
      token.custom = true
    }
    return token
  }

  // tags 刪除時用 delete 留洞，filter 會略過洞
  const tagTokens = computed<TagToken[]>(() => tags.filter((tag) => tag !== undefined).map(toToken))

  const output = computed<ModelValue>(() => (props.groupByKey ? tagsGroupByKey.value : tagTokens.value))

  watch(output, (value) => {
    if (props.groupByKey && tagTokens.value.some((token) => token.operator !== DEFAULT_OPERATOR)) {
      warn('groupByKey format { key: values[] } cannot keep operators; use the default tag array format')
    }
    emit('update:modelValue', value)
  })

  // ============== INPUT ==============

  const toTokens = (input: ModelValue): TagToken[] => {
    if (Array.isArray(input)) {
      return input
    }
    // 1.x 格式：沒有 key 的 tag 會被歸在 "null" 這個 key 底下
    return Object.entries(input).flatMap(([key, values]) =>
      values
        .filter((value): value is string => value != null)
        .map((value) => ({ key: key === 'null' ? null : key, operator: DEFAULT_OPERATOR, value }))
    )
  }

  const isSameAsCurrent = (input: ModelValue): boolean => {
    const current = Array.isArray(input) ? tagTokens.value : tagsGroupByKey.value
    return JSON.stringify(input) === JSON.stringify(current)
  }

  const resolveToken = (token: TagToken): Partial<TagModel> | null => {
    const { key, value } = token

    if (value == null || value === '') {
      warn(`ignored a tag without value (key: ${key})`)
      return null
    }

    if (key == null) {
      if (props.create == false) {
        warn(`ignored "${value}": a tag without key needs props create to be true`)
        return null
      }
      if (token.operator != null && token.operator !== DEFAULT_OPERATOR) {
        warn(`ignored "${value}": a tag without key only supports the default operator "${DEFAULT_OPERATOR}"`)
        return null
      }
      return { key: null, value, valueElm: null, displayValue: true, operator: DEFAULT_OPERATOR, operatorElm: DEFAULT_OPERATOR }
    }

    const status = dropdownStatus[key]
    if (status == undefined) {
      warn(`ignored "${value}": no <v-tag-dropdown> with value "${key}"`)
      return null
    }

    // 沒給運算子就用 dropdown 的第一個；給了但不在清單裡就丟棄
    const operator = token.operator == null
      ? status.operators[0]
      : status.operators.find((item) => item.value === token.operator)
    if (operator == undefined) {
      warn(`ignored "${value}": dropdown "${key}" has no operator "${token.operator}"`)
      return null
    }

    const base: Partial<TagModel> = {
      key,
      value,
      titleElm: status.titleElm,
      classList: status.classList,
      custom: status.custom,
      operator: operator.value,
      operatorElm: operator.label,
    }

    const option = status.options[value]
    if (option != undefined) {
      return { ...base, valueElm: option.valueElm, displayValue: option.displayValue }
    }

    if (status.custom) {
      return { ...base, valueElm: null, displayValue: true }
    }

    warn(`ignored "${value}": dropdown "${key}" has no such option and custom is false`)
    return null
  }

  const applyModelValue = (input: ModelValue | undefined): void => {
    if (input == null || isSameAsCurrent(input)) {
      return
    }

    const seen = new Set<string>()
    const resolved: Partial<TagModel>[] = []
    for (const token of toTokens(input)) {
      const id = JSON.stringify([token.key, token.operator ?? DEFAULT_OPERATOR, token.value])
      if (seen.has(id)) {
        warn(`ignored duplicate tag "${token.value}" (key: ${token.key})`)
        continue
      }
      seen.add(id)

      const tag = resolveToken(token)
      if (tag != null) {
        resolved.push(tag)
      }
    }

    dep.editTagIndex.value = -1
    tags.splice(0, tags.length)
    resolved.forEach((tag) => dep.setTagToTags(tag))
    dep.log('v-model', `applied ${resolved.length} tag(s) from v-model`, 'success')
  }

  // 子元件（dropdown／option）都掛載完才能比對 option；dropdown 把 option 資訊寫進
  // dropdownStatus 是 watchEffect，要等下一次 flush，所以先 nextTick。
  // 掛載時 v-model 為空就不動，保留 option 的 selected 自動產生的 tag
  onMounted(async () => {
    await nextTick()
    if (props.modelValue != null && toTokens(props.modelValue).length > 0) {
      applyModelValue(props.modelValue)
    }
  })

  watch(
    () => props.modelValue,
    (value) => applyModelValue(value),
    { deep: true }
  )

  return {
    tagTokens,
  }
}
