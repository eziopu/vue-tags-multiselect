import { computed } from 'vue'
import type {
  AppProps,
  ProcessedDropdown,
  ProcessedOption,
  OptionsInput,
  DropdownInputObject,
  OptionInputObject
} from '../types'
import type { UseProcessOptionsDeps } from './types'
import { vDropdownProps, vOptionProps } from '../components/slots/models'

// 陣列／物件 prop 的 default 是工廠函式，要呼叫後才是預設值
type DefaultValue<D> = D extends (...args: never[]) => infer R ? R : D
type PropsDefaults<T extends Record<string, { default: unknown }>> = {
  [K in keyof T]: DefaultValue<T[K]['default']>
}

function extractDefaults<T extends Record<string, { default: unknown }>>(
  propsDefinition: T
): PropsDefaults<T> {
  const defaults = {} as PropsDefaults<T>

  for (const key of Object.keys(propsDefinition) as (keyof T)[]) {
    const value = propsDefinition[key].default
    defaults[key] = (typeof value === 'function' ? value() : value) as PropsDefaults<T>[typeof key]
  }

  return defaults
}

export default function useProcessOptions(props: Readonly<AppProps>, dep: UseProcessOptionsDeps) {
  const vDropdownTemplate = {
    ...extractDefaults(vDropdownProps()),
    values: [] as ProcessedOption[]
  }
  const vOptionTemplate = { ...extractDefaults(vOptionProps()), html: undefined }

  // 每次都讀 props.options：整個換掉（例如從 API 載入後重新指定）也會重新計算
  const processedOptions = computed<ProcessedDropdown[]>(() => convert(props.options ?? {}))

  /**
   * 補上 v-for 的 key：依 value（option 另外分標題與值），不用陣列位置。
   * 伺服器搜尋換掉清單時，留下來的 option 沿用原本的元件，不會因為位置變了整批重新掛載；
   * 同一份清單裡重複的 value 依出現順序加上序號，key 才不會相同
   */
  function withKeys<T extends object>(
    items: T[],
    idOf: (item: T) => string
  ): (T & { key: string })[] {
    const counts = new Map<string, number>()
    return items.map((item) => {
      const id = idOf(item)
      const count = counts.get(id) ?? 0
      counts.set(id, count + 1)
      return { ...item, key: count == 0 ? id : `${id}#${count}` }
    })
  }

  const convertOptions = (inputs: (string | OptionInputObject)[]): ProcessedOption[] =>
    withKeys(inputs.map(convertOption), (option) => JSON.stringify([option.title, option.value]))

  // 只有 html 以 HTML 渲染（使用者明確要的 HTML）；字串簡寫與 value 是資料（常來自 API），
  // 沒有 html 時以純文字顯示，避免資料裡的標籤被當成 HTML 執行（XSS）
  function convertOption(input: string | OptionInputObject): Omit<ProcessedOption, 'key'> {
    if (Array.isArray(input)) {
      dep.log(
        `props options convert()`,
        `option ${input} Invalid input format, string or object please`,
        `error`
      )
      // 不合法的 option 以全預設值渲染（與傳入空物件時 v-tag-option 套用 props 預設值的結果相同）
      return { ...vOptionTemplate }
    }
    if (typeof input === 'string') {
      return { ...vOptionTemplate, value: input }
    }
    return { ...vOptionTemplate, ...input }
  }

  function convert(input: OptionsInput): ProcessedDropdown[] {
    if (Array.isArray(input)) {
      // [{ value: 'country', disabled: true, values: ['Māre', 'Eldia'] }, ... ]
      const dropdowns = input.map((item: DropdownInputObject) => ({
        ...vDropdownTemplate,
        ...item,
        values: convertOptions(item.values ?? [])
      }))
      return withKeys(dropdowns, (dropdown) => JSON.stringify(dropdown.value))
    } else if (input !== null && typeof input === 'object') {
      // { country: ['Māre', 'Eldia'], remark: ['yes'] }
      // { country: [{ title: true, value: 'country' }, 'Māre', 'Eldia'], remark: ['yes'] }
      const dropdowns = Object.keys(input).map((key: string) => ({
        ...vDropdownTemplate,
        value: key,
        values: convertOptions(input[key] ?? [])
      }))
      return withKeys(dropdowns, (dropdown) => JSON.stringify(dropdown.value))
    }
    // 只記 log、不 throw：computed 在渲染時執行，throw 會讓整個元件渲染失敗
    dep.log('props options convert()', 'Invalid input format', 'error')
    return []
  }

  return {
    processedOptions
  }
}
