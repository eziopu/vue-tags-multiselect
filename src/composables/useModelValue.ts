import { computed, watch, onMounted, nextTick } from 'vue'
import type { AppEmit, AppProps, ModelValue, TagModel, TagToken } from '../types'
import { DEFAULT_OPERATOR } from '../models'
import toTagToken from '../utils/toTagToken'
import type { UseModelValueDeps } from './types'

/**
 * v-model 的輸出與雙向綁定。
 * - 預設輸出 tag 陣列（TagToken[]），`groupByKey` 開啟時輸出 1.x 的 `{ key: values[] }`
 * - 外部設值時依 dropdown 的 option 組出與點選相同的 tag；對不到 option 時，
 *   dropdown 有開 custom 就收下（純文字），否則先不顯示並在 debugLog 警告
 * - v-model 有值時 option 的 `selected` 不生效；v-model 為空（或沒綁）才由 `selected` 產生 tag 並 emit
 * - 外部設值不回寫父層（同原生 `<select v-model>`）：對不到的值仍留在父層。
 *   使用者改動 tag 之前，有新的 dropdown／option／運算子註冊時會再套用一次，
 *   選項從 API 載入也能補上；使用者一改動，就以畫面為準 emit
 */
export default function useModelValue(
  props: Readonly<AppProps>,
  emit: AppEmit,
  dep: UseModelValueDeps
) {
  const { tags, tagsGroupByKey, dropdownStatus } = dep

  const warn = (message: string) => dep.log('v-model', message, 'warning')

  // 最後一次外部設定、且有值還對不到選項的 v-model；使用者改動 tag 後清掉
  let pendingModelValue: ModelValue | null = null
  // 套用外部值後的輸出；輸出等於它代表變動來自外部設值，不 emit
  let appliedOutput: string | null = null

  // ============== OUTPUT ==============

  // emit 複本：送出 computed 的快取本身的話，父層原地改它（push／splice／改欄位）等於改到內部快取，
  // 之後與目前輸出比對永遠相同，畫面不會更新
  const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

  const tagTokens = computed<TagToken[]>(() => tags.map(toTagToken))

  const output = computed<ModelValue>(() =>
    props.groupByKey ? tagsGroupByKey.value : tagTokens.value
  )

  watch(output, (value) => {
    if (appliedOutput !== null && JSON.stringify(value) === appliedOutput) {
      return
    }
    if (pendingModelValue !== null) {
      warn('tags changed by the user; values from v-model that never matched an option are dropped')
    }
    pendingModelValue = null
    appliedOutput = null

    if (props.groupByKey && tagTokens.value.some((token) => token.operator !== DEFAULT_OPERATOR)) {
      warn(
        'groupByKey format { key: values[] } cannot keep operators; use the default tag array format'
      )
    }
    emit('update:modelValue', copy(value))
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

  /** 對不到 dropdown／option／運算子：之後註冊進來就可能對得到，先等著 */
  const WAITING = 'waiting'

  const resolveToken = (token: TagToken): Partial<TagModel> | typeof WAITING | null => {
    const { key, value } = token

    if (value == null || value === '') {
      warn(`ignored a tag without value (key: ${key})`)
      return null
    }

    if (key == null) {
      if (props.creatable == false) {
        warn(`ignored "${value}": a tag without key needs props creatable to be true`)
        return null
      }
      if (token.operator != null && token.operator !== DEFAULT_OPERATOR) {
        warn(
          `ignored "${value}": a tag without key only supports the default operator "${DEFAULT_OPERATOR}"`
        )
        return null
      }
      return {
        key: null,
        value,
        valueElm: null,
        displayValue: true,
        operator: DEFAULT_OPERATOR,
        operatorElm: DEFAULT_OPERATOR
      }
    }

    const status = dropdownStatus[key]
    if (status == undefined) {
      warn(`not shown yet "${value}": no <v-tag-dropdown> with value "${key}"`)
      return WAITING
    }

    // 沒給運算子就用 dropdown 的第一個；給了但不在清單裡就先等
    const operator =
      token.operator == null
        ? status.operators[0]
        : status.operators.find((item) => item.value === token.operator)
    if (operator == undefined) {
      warn(`not shown yet "${value}": dropdown "${key}" has no operator "${token.operator}"`)
      return WAITING
    }

    const base: Partial<TagModel> = {
      key,
      value,
      titleElm: status.titleElm,
      titleContent: dep.findOptionContent(key, null),
      classList: status.classList,
      custom: status.custom,
      operator: operator.value,
      operatorElm: operator.label
    }

    const option = status.options[value]
    if (option != undefined) {
      return {
        ...base,
        valueElm: option.valueElm,
        valueContent: dep.findOptionContent(key, value),
        displayValue: option.displayValue
      }
    }

    if (status.custom) {
      return { ...base, valueElm: null, displayValue: true }
    }

    warn(`not shown yet "${value}": dropdown "${key}" has no such option and custom is false`)
    return WAITING
  }

  const applyModelValue = (input: ModelValue | undefined): void => {
    if (input == null || isSameAsCurrent(input)) {
      return
    }

    const resolved: Partial<TagModel>[] = []
    let isWaiting = false
    for (const token of toTokens(input)) {
      const tag = resolveToken(token)
      if (tag === WAITING) {
        isWaiting = true
      } else if (tag != null) {
        resolved.push(tag)
      }
    }

    dep.editTagId.value = -1
    tags.splice(0, tags.length)
    // 重複由 setTagToTags 擋：要等運算子解析完才比得出來（沒給運算子 = dropdown 的第一個）
    for (const tag of resolved) {
      if (dep.setTagToTags(tag) == false) {
        warn(`ignored duplicate tag "${tag.value}" (key: ${tag.key})`)
      }
    }
    pendingModelValue = isWaiting ? input : null
    appliedOutput = JSON.stringify(output.value)
    dep.log('v-model', `applied ${tags.length} tag(s) from v-model`, 'success')
  }

  // 目前註冊了哪些 dropdown／option／運算子。dropdownStatus 每次更新都會換成新物件，
  // 不能直接 deep watch（套用 tag 也會觸發它），所以只比對這份字串
  const registeredOptions = computed(() =>
    JSON.stringify(
      Object.entries(dropdownStatus).map(([key, status]) => [
        key,
        status.custom,
        status.operators.map((operator) => operator.value),
        Object.keys(status.options)
      ])
    )
  )

  watch(registeredOptions, () => {
    if (pendingModelValue !== null) {
      dep.log('v-model', 'options changed, apply v-model again')
      applyModelValue(pendingModelValue)
    }
  })

  // option 掛載時讀它決定 selected 要不要產生 tag：v-model 有值就以 v-model 為準。
  // 選項之後才載入（父層的值還在等 option）時也一樣，selected 不會蓋掉父層的值
  const hasModelValue = computed(
    () => props.modelValue != null && toTokens(props.modelValue).length > 0
  )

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
    hasModelValue
  }
}
